import { BookingStatus, VehicleStatus, type Booking } from "@prisma/client";
import {
  removeBookingCalendarBlock,
  syncVehicleCalendarBlocks,
} from "@/lib/calendar/blocks";
import { prisma } from "@/lib/prisma";
import { sendPushToUser } from "@/lib/security/web-push";

export type BookingValidationFields = Pick<
  Booking,
  "status" | "confirmationType" | "adminValidatedAt"
>;

export function bookingRequiresAdminApproval(booking: BookingValidationFields): boolean {
  return (
    booking.status === BookingStatus.en_attente &&
    booking.confirmationType === "validated" &&
    booking.adminValidatedAt == null
  );
}

export function canInitiateBookingPayment(booking: BookingValidationFields): boolean {
  if (booking.status !== BookingStatus.en_attente) return false;
  if (booking.confirmationType === "validated" && booking.adminValidatedAt == null) {
    return false;
  }
  return true;
}

export async function approveBookingByAdmin(bookingId: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) {
    throw new Error("Réservation introuvable.");
  }
  if (!bookingRequiresAdminApproval(booking)) {
    throw new Error("Cette réservation n'est pas en attente de validation.");
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: { adminValidatedAt: new Date() },
  });

  void sendPushToUser(booking.userId, {
    title: "Réservation validée",
    body: "Votre demande a été acceptée. Vous pouvez régler l'acompte depuis Mes réservations.",
    url: "/compte/reservations",
    tag: `booking-approved-${booking.id}`,
  }).catch(() => undefined);

  return updated;
}

export async function rejectBookingByAdmin(bookingId: string, reason?: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { vehicle: true },
  });
  if (!booking) {
    throw new Error("Réservation introuvable.");
  }
  if (booking.status !== BookingStatus.en_attente) {
    throw new Error("Seules les réservations en attente peuvent être refusées.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.annulee,
        returnNotes: reason?.trim()
          ? `Refusée par l'administration : ${reason.trim()}`
          : booking.returnNotes,
      },
    });
    if (booking.vehicle.status === VehicleStatus.reserve) {
      await tx.vehicle.update({
        where: { id: booking.vehicleId },
        data: { status: VehicleStatus.disponible },
      });
    }
  });

  await removeBookingCalendarBlock(bookingId);
  await syncVehicleCalendarBlocks(booking.vehicleId);

  void sendPushToUser(booking.userId, {
    title: "Réservation refusée",
    body: reason?.trim()
      ? reason.trim()
      : "Votre demande de réservation n'a pas été acceptée.",
    url: "/compte/reservations",
    tag: `booking-rejected-${booking.id}`,
  }).catch(() => undefined);
}
