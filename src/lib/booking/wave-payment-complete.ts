import {
  BookingStatus,
  PaymentStatus,
  type PrismaClient,
} from "@prisma/client";
import { applyPromotionsOnPaymentComplete } from "@/lib/promotions/finalize";
import { computeDepositAmount } from "@/lib/payment/checkout";
import { mapMethodIdToPrisma } from "@/lib/payment/map-prisma";
import { getWaveCheckoutSession } from "@/lib/payment/wave/client";
import { writeAuditLog } from "@/lib/security/audit";
import { prisma } from "@/lib/prisma";

export async function completeBookingPaymentFromWaveWebhook(
  payload: { bookingId: string; waveSessionId: string },
  db: PrismaClient = prisma,
): Promise<{ ok: true; updated: boolean } | { ok: false; reason: string }> {
  const { bookingId, waveSessionId } = payload;

  const existingPaid = await db.payment.findFirst({
    where: { stripeSessionId: waveSessionId, status: PaymentStatus.paye },
    select: { id: true },
  });
  if (existingPaid) {
    return { ok: true, updated: false };
  }

  const session = await getWaveCheckoutSession(waveSessionId).catch(() => null);
  if (!session) {
    return { ok: false, reason: "wave_session_invalid" };
  }
  if (session.payment_status !== "succeeded" || session.checkout_status !== "complete") {
    return { ok: false, reason: "not_paid" };
  }

  const pending = await db.payment.findFirst({
    where: {
      bookingId,
      stripeSessionId: waveSessionId,
      status: PaymentStatus.en_attente,
    },
  });

  const booking = await db.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.status !== BookingStatus.en_attente) {
    return { ok: true, updated: false };
  }

  const expectedAmount = pending?.amount ?? (await computeDepositAmount(booking.totalPrice));
  const paidAmount = Number.parseInt(session.amount, 10);
  if (!Number.isFinite(paidAmount) || paidAmount < Math.round(expectedAmount)) {
    return { ok: false, reason: "amount_too_low" };
  }

  const mapped = mapMethodIdToPrisma("wave_ci");

  await db.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.confirmee },
    });

    if (pending) {
      await tx.payment.update({
        where: { id: pending.id },
        data: {
          status: PaymentStatus.paye,
          paidAt: new Date(),
          amount: paidAmount,
        },
      });
    } else {
      await tx.payment.create({
        data: {
          bookingId,
          userId: booking.userId,
          amount: paidAmount,
          currency: booking.currency,
          status: PaymentStatus.paye,
          method: mapped.method,
          methodDetail: mapped.methodDetail,
          stripeSessionId: waveSessionId,
          paidAt: new Date(),
        },
      });
    }
  });

  await applyPromotionsOnPaymentComplete({
    userId: booking.userId,
    bookingId,
    paidAmount,
  });

  await writeAuditLog({
    userId: booking.userId,
    action: "payment_completed",
    resource: "booking",
    resourceId: bookingId,
    metadata: { waveSessionId, amount: paidAmount, paymentMethodId: "wave_ci" },
  });

  return { ok: true, updated: true };
}
