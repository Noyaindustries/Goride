import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { computeDepositAmount } from "@/lib/payment/checkout";

export type StripeSessionVerifyResult =
  | {
      ok: true;
      paymentMethodId: string | null;
      depositAmount: number;
    }
  | { ok: false; reason: string };

/**
 * Vérifie auprès de Stripe qu'une Checkout Session est payée et liée à la réservation attendue.
 * Empêche la finalisation avec un montant ou un bookingId forgés.
 */
export async function verifyPaidStripeCheckoutSession(
  bookingId: string,
  stripeSessionId: string,
): Promise<StripeSessionVerifyResult> {
  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) {
    return { ok: false, reason: "stripe_not_configured" };
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { id: true, totalPrice: true, currency: true },
  });
  if (!booking) {
    return { ok: false, reason: "booking_not_found" };
  }

  const stripe = new Stripe(stripeKey);
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(stripeSessionId);
  } catch {
    return { ok: false, reason: "stripe_session_invalid" };
  }

  if (session.payment_status !== "paid") {
    return { ok: false, reason: "not_paid" };
  }

  if (session.metadata?.bookingId !== bookingId) {
    return { ok: false, reason: "booking_mismatch" };
  }

  const expectedDeposit = await computeDepositAmount(booking.totalPrice);
  const expectedMinor = Math.round(expectedDeposit * 100);
  const paidMinor = session.amount_total ?? 0;

  if (paidMinor < expectedMinor) {
    return { ok: false, reason: "amount_too_low" };
  }

  const currency = booking.currency.toLowerCase();
  if (session.currency && session.currency.toLowerCase() !== currency) {
    return { ok: false, reason: "currency_mismatch" };
  }

  const metaDeposit = session.metadata?.depositAmount;
  const depositFromMeta =
    metaDeposit && Number.isFinite(Number(metaDeposit)) && Number(metaDeposit) > 0
      ? Number(metaDeposit)
      : expectedDeposit;

  return {
    ok: true,
    paymentMethodId: session.metadata?.paymentMethodId ?? null,
    depositAmount: Math.min(depositFromMeta, expectedDeposit),
  };
}
