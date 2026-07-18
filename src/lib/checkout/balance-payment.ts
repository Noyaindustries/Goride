import { PaymentStatus } from "@prisma/client";
import Stripe from "stripe";
import { buildManualInstructions, buildPaymentReference } from "@/lib/payment/manual-instructions";
import { getPaymentMethod } from "@/lib/payment/methods";
import { mapMethodIdToPrisma } from "@/lib/payment/map-prisma";
import type { CheckoutResult, PaymentMethodId } from "@/lib/payment/types";
import { prisma } from "@/lib/prisma";

/** Paiement du solde frais de retour (facture check-out). */
export async function initiateCheckoutBalancePayment(params: {
  bookingId: string;
  userId: string;
  paymentMethodId?: PaymentMethodId;
  siteUrl: string;
}): Promise<CheckoutResult> {
  const booking = await prisma.booking.findFirst({
    where: { id: params.bookingId, userId: params.userId },
    include: { checkout: true, vehicle: true, payments: true },
  });

  if (!booking?.checkout?.balancePaymentId) {
    throw new Error("Aucun solde à régler.");
  }

  const payment = booking.payments.find((p) => p.id === booking.checkout!.balancePaymentId);
  if (!payment) throw new Error("Paiement introuvable.");
  if (payment.status === PaymentStatus.paye) {
    throw new Error("Solde déjà réglé.");
  }
  if (payment.amount <= 0) {
    throw new Error("Aucun montant dû.");
  }

  const methodId = params.paymentMethodId ?? "card_visa";
  const stripeKey = process.env.STRIPE_SECRET_KEY;

  if (stripeKey && methodId.startsWith("card")) {
    const stripe = new Stripe(stripeKey);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${params.siteUrl}/reservations/${params.bookingId}/retour?paid=1`,
      cancel_url: `${params.siteUrl}/reservations/${params.bookingId}/retour?paid=0`,
      metadata: {
        bookingId: params.bookingId,
        paymentId: payment.id,
        checkoutBalance: "1",
      },
      line_items: [
        {
          price_data: {
            currency: booking.currency.toLowerCase(),
            unit_amount: Math.round(payment.amount * 100),
            product_data: {
              name: `Frais de retour — ${booking.vehicle.brand} ${booking.vehicle.model}`,
            },
          },
          quantity: 1,
        },
      ],
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: { stripeSessionId: session.id },
    });

    return { type: "stripe", url: session.url!, sessionId: session.id };
  }

  const method = getPaymentMethod(methodId);
  if (!method?.usesManualFlow) {
    throw new Error("Paiement carte indisponible — configurez STRIPE_SECRET_KEY.");
  }

  const reference = payment.paymentReference ?? buildPaymentReference(booking.id);
  const instructions = buildManualInstructions({
    methodId,
    reference,
    amount: payment.amount,
    currency: booking.currency,
  });
  const mapped = mapMethodIdToPrisma(methodId);

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      method: mapped.method,
      methodDetail: mapped.methodDetail,
      paymentReference: reference,
    },
  });

  return {
    type: "manual",
    paymentId: payment.id,
    reference,
    methodId,
    instructions,
    redirectUrl: `${params.siteUrl}/reservations/${params.bookingId}/retour?manual_payment=1&paymentId=${payment.id}`,
  };
}

export async function markCheckoutBalancePaid(paymentId: string) {
  await prisma.payment.update({
    where: { id: paymentId },
    data: { status: PaymentStatus.paye, paidAt: new Date() },
  });
}
