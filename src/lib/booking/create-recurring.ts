import { BookingSeriesStatus, type RecurrenceFrequency, type User } from "@prisma/client";
import type { RentalType } from "@/lib/booking-options";
import { prisma } from "@/lib/prisma";
import { shouldAutoConfirmBooking } from "@/lib/booking/reservation-config";
import { createSingleBooking } from "@/lib/booking/create-booking";
import { buildRecurringOccurrences } from "@/lib/booking/recurring";
import {
  RECURRING_MAX_OCCURRENCES,
  RECURRING_MIN_OCCURRENCES,
  validateReservationWindow,
} from "@/lib/booking/reservation-rules";

export async function createRecurringBookings(
  user: User,
  input: {
    vehicleId: string;
    startDate: string;
    endDate: string;
    frequency: RecurrenceFrequency;
    occurrenceCount: number;
    pickupNotes?: string;
    rentalType?: RentalType;
    durationDays?: number;
    durationHours?: number;
  },
) {
  const start = new Date(input.startDate);
  const end = new Date(input.endDate);
  const count = input.occurrenceCount;

  if (count < RECURRING_MIN_OCCURRENCES || count > RECURRING_MAX_OCCURRENCES) {
    throw new Error(
      `Entre ${RECURRING_MIN_OCCURRENCES} et ${RECURRING_MAX_OCCURRENCES} occurrences requises.`,
    );
  }

  const validation = validateReservationWindow({
    start,
    end,
    bookingKind: "recurring",
    occurrenceCount: count,
  });
  if (!validation.ok) {
    throw new Error(validation.errors[0] ?? "Récurrence invalide.");
  }

  const slots = buildRecurringOccurrences(start, end, input.frequency, count);
  const autoConfirm = shouldAutoConfirmBooking(user);

  const series = await prisma.bookingSeries.create({
    data: {
      userId: user.id,
      vehicleId: input.vehicleId,
      frequency: input.frequency,
      occurrenceCount: count,
      status: BookingSeriesStatus.active,
    },
  });

  const created: { id: string; startDate: string; endDate: string }[] = [];

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i]!;
    const result = await createSingleBooking(user, {
      userId: user.id,
      vehicleId: input.vehicleId,
      start: slot.start,
      end: slot.end,
      pickupNotes: input.pickupNotes,
      rentalType: input.rentalType,
      durationDays: input.durationDays,
      durationHours: input.durationHours,
      bookingKind: "recurring",
      seriesId: series.id,
      autoConfirm,
      skipOverlapCheck: false,
    });
    created.push({
      id: result.id,
      startDate: slot.start.toISOString(),
      endDate: slot.end.toISOString(),
    });
  }

  return { seriesId: series.id, bookings: created, count: created.length };
}
