import {
  BookingStatus,
  PaymentStatus,
  type PrismaClient,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { applyPromotionsOnPaymentComplete } from "@/lib/promotions/finalize";
import { writeAuditLog } from "@/lib/security/audit";
import { computeDepositAmount } from "@/lib/payment/checkout";
import { mapMethodIdToPrisma } from "@/lib/payment/map-prisma";
import { verifyPaidStripeCheckoutSession } from "@/lib/payment/stripe-session-verify";
import type { PaymentMethodId } from "@/lib/payment/types";

export type StripeWebhookPaymentPayload = {
  bookingId: string;
  stripeSessionId: string;
  paymentMethodId?: string | null;
};

/**
 * Finalise une réservation après paiement Stripe (webhook ou appel interne).
 * Idempotent si la réservation n’est plus en attente.
 */
export async function completeBookingPaymentFromStripeWebhook(
  payload: StripeWebhookPaymentPayload,
  db: PrismaClient = prisma,
): Promise<{ ok: true; updated: boolean } | { ok: false; reason: string }> {
  const { bookingId, stripeSessionId } = payload;

  const existingPaid = await db.payment.findFirst({
    where: { stripeSessionId, status: PaymentStatus.paye },
    select: { id: true },
  });
  if (existingPaid) {
    return { ok: true, updated: false };
  }

  const booking = await db.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.status !== BookingStatus.en_attente) {
    return { ok: true, updated: false };
  }

  let paymentMethodId = payload.paymentMethodId;
  let amount = await computeDepositAmount(booking.totalPrice);

  const verified = await verifyPaidStripeCheckoutSession(bookingId, stripeSessionId);
  if (!verified.ok) {
    await writeAuditLog({
      userId: booking.userId,
      action: "admin_action",
      resource: "booking",
      resourceId: bookingId,
      success: false,
      metadata: { kind: "stripe_verify_failed", reason: verified.reason, stripeSessionId },
    });
    return { ok: false, reason: verified.reason };
  }
  amount = verified.depositAmount;
  paymentMethodId = verified.paymentMethodId ?? paymentMethodId;

  const methodId: PaymentMethodId =
    typeof paymentMethodId === "string" && paymentMethodId.length > 0
      ? (paymentMethodId as PaymentMethodId)
      : "card_visa";
  const mapped = mapMethodIdToPrisma(methodId);

  await db.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.confirmee },
    });
    await tx.payment.create({
      data: {
        bookingId,
        userId: booking.userId,
        amount,
        currency: booking.currency,
        status: PaymentStatus.paye,
        method: mapped.method,
        methodDetail: mapped.methodDetail,
        installmentCount: mapped.installmentCount,
        stripeSessionId,
        paidAt: new Date(),
      },
    });
  });

  await applyPromotionsOnPaymentComplete({
    userId: booking.userId,
    bookingId,
    paidAmount: amount,
  });

  await writeAuditLog({
    userId: booking.userId,
    action: "payment_completed",
    resource: "booking",
    resourceId: bookingId,
    metadata: { stripeSessionId, amount, paymentMethodId: methodId },
  });

  return { ok: true, updated: true };
}
