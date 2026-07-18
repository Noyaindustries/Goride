import type { Booking, Payment, Prisma, Vehicle } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { userBriefSelect } from "@/lib/admin/prisma-selects";

export type UserBrief = {
  id: string;
  name: string;
  email: string;
};

export const DELETED_USER_PLACEHOLDER: UserBrief = {
  id: "deleted",
  name: "Compte supprimé",
  email: "—",
};

export type BookingWithSafeRelations = Booking & {
  user: UserBrief;
  vehicle: Vehicle;
};

/** Évite l'erreur Prisma si une réservation référence un utilisateur supprimé. */
export async function attachUsersToBookings<T extends Pick<Booking, "userId">>(
  bookings: T[],
): Promise<(T & { user: UserBrief })[]> {
  if (bookings.length === 0) return [];

  const userIds = [...new Set(bookings.map((b) => b.userId))];
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: userBriefSelect,
  });
  const userById = new Map(users.map((u) => [u.id, u]));

  return bookings.map((b) => ({
    ...b,
    user: userById.get(b.userId) ?? {
      ...DELETED_USER_PLACEHOLDER,
      id: b.userId,
    },
  }));
}

/** Évite l'erreur Prisma si une réservation référence un utilisateur supprimé. */
export async function findBookingsWithSafeRelations(
  args: Omit<Prisma.BookingFindManyArgs, "include"> = {},
  extraInclude: Omit<Prisma.BookingInclude, "user" | "vehicle"> = {},
): Promise<BookingWithSafeRelations[]> {
  const bookings = await prisma.booking.findMany({
    ...args,
    include: {
      vehicle: true,
      ...extraInclude,
    },
  });
  return attachUsersToBookings(bookings) as Promise<BookingWithSafeRelations[]>;
}

export type PaymentWithSafeBooking = Payment & {
  booking: BookingWithSafeRelations;
};

export async function findPaymentsWithSafeBooking(
  args: Omit<Prisma.PaymentFindManyArgs, "include" | "select"> = {},
): Promise<PaymentWithSafeBooking[]> {
  const payments = await prisma.payment.findMany(args);

  if (payments.length === 0) return [];

  const bookingIds = [...new Set(payments.map((p) => p.bookingId))];
  const bookings = await findBookingsWithSafeRelations({
    where: { id: { in: bookingIds } },
  });
  const bookingById = new Map(bookings.map((booking) => [booking.id, booking]));

  return payments.flatMap((payment) => {
    const booking = bookingById.get(payment.bookingId);
    if (!booking) return [];
    return [{ ...payment, booking }];
  });
}
