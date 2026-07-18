import { BookingStatus, VehicleStatus } from "@prisma/client";
import { removeBookingCalendarBlock, syncVehicleCalendarBlocks } from "@/lib/calendar/blocks";
import { prisma } from "@/lib/prisma";

export type DeleteAdminBookingResult =
  | { ok: true }
  | { error: string; status: number };

/**
 * Suppression définitive d'une réservation et de ses données liées.
 * Opérations séquentielles (Mongo M0 sans transactions multi-documents).
 */
export async function deleteAdminBooking(
  bookingId: string,
): Promise<DeleteAdminBookingResult> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      vehicleId: true,
      seriesId: true,
      status: true,
      vehicle: { select: { status: true } },
    },
  });

  if (!booking) {
    return { error: "Réservation introuvable.", status: 404 };
  }

  await prisma.payment.deleteMany({ where: { bookingId } });
  await prisma.promoRedemption.deleteMany({ where: { bookingId } });
  await prisma.loyaltyLedger.deleteMany({ where: { bookingId } });
  await prisma.vehicleHistory.deleteMany({ where: { bookingId } });

  await removeBookingCalendarBlock(bookingId);

  await prisma.booking.delete({ where: { id: bookingId } });

  if (
    booking.status !== BookingStatus.annulee &&
    booking.status !== BookingStatus.terminee &&
    booking.vehicle.status === VehicleStatus.reserve
  ) {
    const activeOnVehicle = await prisma.booking.count({
      where: {
        vehicleId: booking.vehicleId,
        status: {
          in: [BookingStatus.en_attente, BookingStatus.confirmee, BookingStatus.en_cours],
        },
      },
    });
    if (activeOnVehicle === 0) {
      await prisma.vehicle.update({
        where: { id: booking.vehicleId },
        data: { status: VehicleStatus.disponible },
      });
    }
  }

  await syncVehicleCalendarBlocks(booking.vehicleId);

  if (booking.seriesId) {
    const remaining = await prisma.booking.count({
      where: { seriesId: booking.seriesId },
    });
    if (remaining === 0) {
      await prisma.bookingSeries.delete({ where: { id: booking.seriesId } }).catch(() => undefined);
    }
  }

  return { ok: true };
}
