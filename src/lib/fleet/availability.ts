import { VehicleStatus, type Vehicle } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const BLOCKING_BOOKING_STATUSES = ["en_attente", "confirmee", "en_cours"] as const;

export function parseFleetDateRange(
  startRaw: string | null,
  endRaw: string | null,
): { start: Date; end: Date } | null {
  if (!startRaw || !endRaw) return null;
  const start = new Date(startRaw);
  const end = new Date(endRaw);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return null;
  }
  return { start, end };
}

export async function getOverlappingVehicleIds(
  vehicleIds: string[],
  start: Date,
  end: Date,
): Promise<Set<string>> {
  if (vehicleIds.length === 0) return new Set();

  const bookings = await prisma.booking.findMany({
    where: {
      vehicleId: { in: vehicleIds },
      status: { in: [...BLOCKING_BOOKING_STATUSES] },
      startDate: { lt: end },
      endDate: { gt: start },
    },
    select: { vehicleId: true },
  });

  return new Set(bookings.map((b) => b.vehicleId));
}

export function isVehicleFleetAvailable(
  vehicle: Pick<Vehicle, "status">,
  hasBookingOverlap: boolean,
): boolean {
  if (vehicle.status !== VehicleStatus.disponible) return false;
  return !hasBookingOverlap;
}
