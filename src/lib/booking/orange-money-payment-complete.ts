import {
  BookingStatus,
  PaymentStatus,
  type PrismaClient,
} from "@prisma/client";
import { applyPromotionsOnPaymentComplete } from "@/lib/promotions/finalize";
import { computeDepositAmount } from "@/lib/payment/checkout";
import { mapMethodIdToPrisma } from "@/lib/payment/map-prisma";
import { getOrangeTransactionStatus } from "@/lib/payment/orange-money/client";
import { orangeOrderIdBooking } from "@/lib/payment/orange-money/config";
import { writeAuditLog } from "@/lib/security/audit";
import { prisma } from "@/lib/prisma";

export async function completeBookingPaymentFromOrangeMoneyWebhook(
  payload: { bookingId: string; payToken: string },
  db: PrismaClient = prisma,
): Promise<{ ok: true; updated: boolean } | { ok: false; reason: string }> {
  const { bookingId, payToken } = payload;

  const existingPaid = await db.payment.findFirst({
    where: { stripeSessionId: payToken, status: PaymentStatus.paye },
    select: { id: true },
  });
  if (existingPaid) {
    return { ok: true, updated: false };
  }

  const pending = await db.payment.findFirst({
    where: {
      bookingId,
      stripeSessionId: payToken,
      status: PaymentStatus.en_attente,
    },
  });

  const booking = await db.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.status !== BookingStatus.en_attente) {
    return { ok: true, updated: false };
  }

  const expectedAmount = pending?.amount ?? (await computeDepositAmount(booking.totalPrice));
  const statusResponse = await getOrangeTransactionStatus({
    orderId: orangeOrderIdBooking(bookingId),
    amount: expectedAmount,
    payToken,
  }).catch(() => null);

  if (!statusResponse || statusResponse.status !== "SUCCESS") {
    return { ok: false, reason: "not_paid" };
  }

  const paidAmount = Math.round(expectedAmount);
  const mapped = mapMethodIdToPrisma("orange_money_ci");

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
          stripeSessionId: payToken,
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
    metadata: { payToken, amount: paidAmount, paymentMethodId: "orange_money_ci" },
  });

  return { ok: true, updated: true };
}
