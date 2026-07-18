import { HOURS_PER_DAY, resolveHourlyRate } from "@/lib/format";
import {
  BOOKING_DEPOSIT_RATE,
  type RentalType,
} from "@/lib/booking-options";

const MS_PER_HOUR = 3_600_000;

export type BookingPriceBreakdown = {
  rentalType: RentalType;
  unitPrice: number;
  unitLabel: string;
  billableHours: number;
  durationText: string;
  rentalSubtotal: number;
  fuelPackage: number;
  total: number;
  depositAmount: number;
  depositRate: number;
  hourlyRate: number;
  /** Tarif horaire stocké (champ `pricePerDay` en base). */
  pricePerHour: number;
};

export function estimateBookingBreakdown(input: {
  rentalType: RentalType;
  pricePerDay: number;
  durationDays: number;
  durationHours: number;
  /** Surcharge la config plateforme (ex. depuis /api/platform/config). */
  depositRate?: number;
  /** @deprecated Le forfait carburant n'est plus facturé automatiquement. */
  fuelPackagePerHour?: number;
}): BookingPriceBreakdown {
  const depositRate = input.depositRate ?? BOOKING_DEPOSIT_RATE;
  const hourlyRate = resolveHourlyRate(input.pricePerDay);
  const isHourly = input.rentalType === "horaire";
  const billableHours = isHourly
    ? input.durationHours
    : input.durationDays * HOURS_PER_DAY;
  const durationText = isHourly
    ? `${input.durationHours} heure${input.durationHours > 1 ? "s" : ""}`
    : `${input.durationDays} jour${input.durationDays > 1 ? "s" : ""} (${billableHours} h)`;
  const rentalSubtotal = billableHours * hourlyRate;
  const fuelPackage = 0;
  const total = rentalSubtotal;
  const depositAmount = Math.ceil(total * depositRate);

  return {
    rentalType: input.rentalType,
    unitPrice: hourlyRate,
    unitLabel: "/ h",
    billableHours,
    durationText,
    rentalSubtotal,
    fuelPackage,
    total,
    depositAmount,
    depositRate,
    hourlyRate,
    pricePerHour: hourlyRate,
  };
}

/** Durée facturable en heures (minimum 1 h, arrondi au supérieur). */
export function hoursBetween(start: Date, end: Date): number {
  const hours = Math.ceil((end.getTime() - start.getTime()) / MS_PER_HOUR);
  return Math.max(1, hours);
}

export function estimateBookingPrice(
  start: Date,
  end: Date,
  pricePerDay: number,
): { totalHours: number; hourlyRate: number; totalPrice: number } {
  const totalHours = hoursBetween(start, end);
  const hourlyRate = resolveHourlyRate(pricePerDay);
  return {
    totalHours,
    hourlyRate,
    totalPrice: totalHours * hourlyRate,
  };
}

export async function hasBookingOverlap(
  vehicleId: string,
  startDate: Date,
  endDate: Date,
  excludeBookingId?: string
): Promise<boolean> {
  const { prisma } = await import("@/lib/prisma");
  const bookings = await prisma.booking.findMany({
    where: {
      vehicleId,
      status: { notIn: ["annulee", "terminee"] },
      ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
    },
  });

  return bookings.some(
    (b) => b.startDate < endDate && b.endDate > startDate
  );
}
