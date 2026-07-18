import { BookingStatus, PaymentStatus, type PrismaClient } from "@prisma/client";
import { computeDepositAmount } from "@/lib/payment/checkout";
import { mapMethodIdToPrisma } from "@/lib/payment/map-prisma";
import { getWaveCheckoutSession } from "@/lib/payment/wave/client";
import { applyPromotionsOnPaymentComplete } from "@/lib/promotions/finalize";
import { prisma } from "@/lib/prisma";

export async function completeBookingGroupPaymentFromWaveWebhook(
  payload: { bookingGroupId: string; waveSessionId: string },
  db: PrismaClient = prisma,
): Promise<{ ok: true; updated: number } | { ok: false; reason: string }> {
  const existingPaid = await db.payment.findFirst({
    where: { stripeSessionId: payload.waveSessionId, status: PaymentStatus.paye },
    select: { id: true },
  });
  if (existingPaid) {
    return { ok: true, updated: 0 };
  }

  const session = await getWaveCheckoutSession(payload.waveSessionId).catch(() => null);
  if (!session) {
    return { ok: false, reason: "wave_session_invalid" };
  }
  if (session.payment_status !== "succeeded" || session.checkout_status !== "complete") {
    return { ok: false, reason: "not_paid" };
  }

  const bookings = await db.booking.findMany({
    where: { bookingGroupId: payload.bookingGroupId },
    include: { vehicle: true },
    orderBy: { createdAt: "asc" },
  });
  if (bookings.length < 2) {
    return { ok: false, reason: "bookings_not_found" };
  }

  let expectedTotal = 0;
  for (const booking of bookings) {
    expectedTotal += await computeDepositAmount(booking.totalPrice);
  }

  const paidAmount = Number.parseInt(session.amount, 10);
  if (!Number.isFinite(paidAmount) || paidAmount < Math.round(expectedTotal)) {
    return { ok: false, reason: "amount_too_low" };
  }

  const mapped = mapMethodIdToPrisma("wave_ci");
  let updated = 0;

  for (const booking of bookings) {
    if (booking.status !== BookingStatus.en_attente) continue;
    const depositAmount = await computeDepositAmount(booking.totalPrice);

    const pending = await db.payment.findFirst({
      where: { bookingId: booking.id, status: PaymentStatus.en_attente },
    });

    await db.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: BookingStatus.confirmee },
      });

      if (pending) {
        await tx.payment.update({
          where: { id: pending.id },
          data: {
            status: PaymentStatus.paye,
            paidAt: new Date(),
            amount: depositAmount,
            stripeSessionId: payload.waveSessionId,
          },
        });
      } else {
        await tx.payment.create({
          data: {
            bookingId: booking.id,
            userId: booking.userId,
            amount: depositAmount,
            currency: booking.currency,
            status: PaymentStatus.paye,
            method: mapped.method,
            methodDetail: mapped.methodDetail,
            stripeSessionId: payload.waveSessionId,
            paidAt: new Date(),
          },
        });
      }
    });

    await applyPromotionsOnPaymentComplete({
      userId: booking.userId,
      bookingId: booking.id,
      paidAmount: depositAmount,
    });

    updated += 1;
  }

  return { ok: true, updated };
}
