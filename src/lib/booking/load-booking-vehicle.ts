import { prisma } from "@/lib/prisma";
import { serializeVehicleListItem } from "@/lib/fleet/serialize";
import { bookingSnapshotFromListItem, type BookingVehicleSnapshot } from "@/lib/booking/vehicle-snapshot";

export async function loadBookingVehicleSnapshot(
  vehicleId: string,
): Promise<BookingVehicleSnapshot | null> {
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!vehicle) return null;
  return bookingSnapshotFromListItem(serializeVehicleListItem(vehicle));
}
