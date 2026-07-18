import { BookingStatus } from "@prisma/client";
import { PRICING_LIMITS } from "@/lib/pricing/config";
import { prisma } from "@/lib/prisma";

const ACTIVE: BookingStatus[] = [
  BookingStatus.en_attente,
  BookingStatus.confirmee,
  BookingStatus.en_cours,
];

export type DemandMetrics = {
  vehicleOccupancy: number;
  categoryOccupancy: number;
  demandScore: number;
  demandLevel: "low" | "medium" | "high";
};

export async function measureDemand(params: {
  vehicleId: string;
  category: string;
  agencyCity: string;
  windowStart: Date;
  windowEnd: Date;
}): Promise<DemandMetrics> {
  const horizonStart = new Date(params.windowStart);
  horizonStart.setDate(horizonStart.getDate() - 7);
  const horizonEnd = new Date(params.windowEnd);
  horizonEnd.setDate(horizonEnd.getDate() + 14);

  const [vehicleBookings, categoryBookings] = await Promise.all([
    prisma.booking.count({
      where: {
        vehicleId: params.vehicleId,
        status: { in: ACTIVE },
        startDate: { lte: horizonEnd },
        endDate: { gte: horizonStart },
      },
    }),
    prisma.booking.count({
      where: {
        status: { in: ACTIVE },
        startDate: { lte: horizonEnd },
        endDate: { gte: horizonStart },
        vehicle: {
          category: params.category,
          city: params.agencyCity,
        },
      },
    }),
  ]);

  const vehicleOccupancy = Math.min(1, vehicleBookings / 4);
  const categoryOccupancy = Math.min(1, categoryBookings / 24);
  const demandScore = Math.round((vehicleOccupancy * 55 + categoryOccupancy * 45) * 100);

  let demandLevel: DemandMetrics["demandLevel"] = "low";
  if (demandScore >= 65) demandLevel = "high";
  else if (demandScore >= 35) demandLevel = "medium";

  return { vehicleOccupancy, categoryOccupancy, demandScore, demandLevel };
}

export function demandMultiplierFromMetrics(metrics: DemandMetrics): number {
  const blend = metrics.vehicleOccupancy * 0.6 + metrics.categoryOccupancy * 0.4;
  const raw = 1 + blend * 0.35;
  return Math.min(
    PRICING_LIMITS.demandMultiplierMax,
    Math.max(PRICING_LIMITS.demandMultiplierMin, raw),
  );
}
