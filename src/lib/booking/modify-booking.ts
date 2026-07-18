import type { User } from "@prisma/client";
import { hasBookingOverlap } from "@/lib/bookings";
import { prisma } from "@/lib/prisma";
import { upsertBookingCalendarBlock } from "@/lib/calendar/blocks";
import { canModifyBookingFree, validateReservationWindow } from "@/lib/booking/reservation-rules";

export async function modifyBookingDates(
  user: User,
  bookingId: string,
  startDate: string,
  endDate: string,
) {
  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, userId: user.id },
  });

  if (!booking) {
    throw new Error("Réservation introuvable.");
  }

  const check = canModifyBookingFree({
    startDate: booking.startDate,
    status: booking.status,
    freeModificationsUsed: booking.freeModificationsUsed,
    flexibleEligible: booking.flexibleEligible,
  });

  if (!check.allowed) {
    throw new Error(check.reason ?? "Modification impossible.");
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  const validation = validateReservationWindow({
    start,
    end,
    bookingKind: booking.bookingKind,
    groupSize: booking.groupSize ?? undefined,
  });

  if (!validation.ok) {
    throw new Error(validation.errors[0] ?? "Nouvelles dates invalides.");
  }

  if (await hasBookingOverlap(booking.vehicleId, start, end, booking.id)) {
    throw new Error("Le véhicule n'est pas disponible sur cette nouvelle période.");
  }

  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: {
      startDate: start,
      endDate: end,
      freeModificationsUsed: booking.freeModificationsUsed + 1,
      bookingKind: validation.resolvedKind,
      flexibleEligible: validation.flags.isFlexible,
    },
  });

  await upsertBookingCalendarBlock({
    vehicleId: booking.vehicleId,
    bookingId: booking.id,
    startAt: start,
    endAt: end,
  });

  return {
    id: updated.id,
    startDate: updated.startDate.toISOString(),
    endDate: updated.endDate.toISOString(),
    freeModificationsUsed: updated.freeModificationsUsed,
    bookingKind: updated.bookingKind,
  };
}
