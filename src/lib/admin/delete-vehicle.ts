import { prisma } from "@/lib/prisma";

export type DeleteAdminVehicleResult =
  | { ok: true }
  | { error: string; status: number };

export async function deleteAdminVehicle(
  vehicleId: string,
): Promise<DeleteAdminVehicleResult> {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    select: { id: true },
  });
  if (!vehicle) {
    return { error: "Introuvable.", status: 404 };
  }

  const [bookingCount, seriesCount] = await Promise.all([
    prisma.booking.count({ where: { vehicleId } }),
    prisma.bookingSeries.count({ where: { vehicleId } }),
  ]);

  if (bookingCount > 0 || seriesCount > 0) {
    const parts: string[] = [];
    if (bookingCount > 0) {
      parts.push(
        `${bookingCount} réservation${bookingCount > 1 ? "s" : ""}`,
      );
    }
    if (seriesCount > 0) {
      parts.push(
        `${seriesCount} série${seriesCount > 1 ? "s" : ""} récurrente${seriesCount > 1 ? "s" : ""}`,
      );
    }
    return {
      error: `Suppression impossible : ce véhicule est lié à ${parts.join(" et ")}. Passez-le en hors service ou contactez le support.`,
      status: 409,
    };
  }

  await prisma.vehicle.delete({ where: { id: vehicleId } });
  return { ok: true };
}
