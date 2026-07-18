import { BookingStatus, PaymentStatus, type PrismaClient } from "@prisma/client";
import Stripe from "stripe";
import { computeDepositAmount } from "@/lib/payment/checkout";
import { mapMethodIdToPrisma } from "@/lib/payment/map-prisma";
import { applyPromotionsOnPaymentComplete } from "@/lib/promotions/finalize";
import type { PaymentMethodId } from "@/lib/payment/types";
import { prisma } from "@/lib/prisma";

export async function completeBookingGroupPaymentFromStripeWebhook(
  payload: {
    bookingGroupId: string;
    stripeSessionId: string;
    paymentMethodId?: string | null;
  },
  db: PrismaClient = prisma,
): Promise<{ ok: true; updated: number } | { ok: false; reason: string }> {
  const existingPaid = await db.payment.findFirst({
    where: { stripeSessionId: payload.stripeSessionId, status: PaymentStatus.paye },
    select: { id: true },
  });
  if (existingPaid) {
    return { ok: true, updated: 0 };
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) {
    return { ok: false, reason: "stripe_not_configured" };
  }

  const stripe = new Stripe(stripeKey);
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(payload.stripeSessionId);
  } catch {
    return { ok: false, reason: "stripe_session_invalid" };
  }

  if (session.payment_status !== "paid") {
    return { ok: false, reason: "not_paid" };
  }

  if (session.metadata?.bookingGroupId !== payload.bookingGroupId) {
    return { ok: false, reason: "group_mismatch" };
  }

  const bookingIds = (session.metadata?.bookingIds ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  if (bookingIds.length < 2) {
    return { ok: false, reason: "booking_ids_missing" };
  }

  const bookings = await db.booking.findMany({
    where: { id: { in: bookingIds }, bookingGroupId: payload.bookingGroupId },
  });
  if (bookings.length !== bookingIds.length) {
    return { ok: false, reason: "bookings_not_found" };
  }

  let expectedTotalDeposit = 0;
  for (const booking of bookings) {
    expectedTotalDeposit += await computeDepositAmount(booking.totalPrice);
  }

  if ((session.amount_total ?? 0) < Math.round(expectedTotalDeposit * 100)) {
    return { ok: false, reason: "amount_too_low" };
  }

  const methodId: PaymentMethodId =
    typeof payload.paymentMethodId === "string" && payload.paymentMethodId.length > 0
      ? (payload.paymentMethodId as PaymentMethodId)
      : (session.metadata?.paymentMethodId as PaymentMethodId) ?? "card_visa";
  const mapped = mapMethodIdToPrisma(methodId);

  let updated = 0;
  for (const booking of bookings) {
    if (booking.status !== BookingStatus.en_attente) continue;
    const depositAmount = await computeDepositAmount(booking.totalPrice);
    await db.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: BookingStatus.confirmee },
      });
      await tx.payment.create({
        data: {
          bookingId: booking.id,
          userId: booking.userId,
          amount: depositAmount,
          currency: booking.currency,
          status: PaymentStatus.paye,
          method: mapped.method,
          methodDetail: mapped.methodDetail,
          stripeSessionId: payload.stripeSessionId,
        },
      });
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
