import { BookingStatus, PaymentStatus, type PrismaClient } from "@prisma/client";
import { computeDepositAmount } from "@/lib/payment/checkout";
import { mapMethodIdToPrisma } from "@/lib/payment/map-prisma";
import { getOrangeTransactionStatus } from "@/lib/payment/orange-money/client";
import { orangeOrderIdGroup } from "@/lib/payment/orange-money/config";
import { applyPromotionsOnPaymentComplete } from "@/lib/promotions/finalize";
import { prisma } from "@/lib/prisma";

export async function completeBookingGroupPaymentFromOrangeMoneyWebhook(
  payload: { bookingGroupId: string; payToken: string },
  db: PrismaClient = prisma,
): Promise<{ ok: true; updated: number } | { ok: false; reason: string }> {
  const existingPaid = await db.payment.findFirst({
    where: { stripeSessionId: payload.payToken, status: PaymentStatus.paye },
    select: { id: true },
  });
  if (existingPaid) {
    return { ok: true, updated: 0 };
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

  const statusResponse = await getOrangeTransactionStatus({
    orderId: orangeOrderIdGroup(payload.bookingGroupId),
    amount: expectedTotal,
    payToken: payload.payToken,
  }).catch(() => null);

  if (!statusResponse || statusResponse.status !== "SUCCESS") {
    return { ok: false, reason: "not_paid" };
  }

  const mapped = mapMethodIdToPrisma("orange_money_ci");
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
            stripeSessionId: payload.payToken,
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
            stripeSessionId: payload.payToken,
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
