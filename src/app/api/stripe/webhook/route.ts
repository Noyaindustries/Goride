import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { completeBookingPaymentFromStripeWebhook } from "@/lib/booking/stripe-payment-complete";

export async function POST(request: NextRequest) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripeKey || !webhookSecret) {
    return NextResponse.json(
      { error: "Configuration Stripe incomplète" },
      { status: 500 },
    );
  }

  const body = await request.text();
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Signature manquante" }, { status: 400 });
  }

  const stripe = new Stripe(stripeKey);
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const bookingGroupId = session.metadata?.bookingGroupId;
    const bookingId = session.metadata?.bookingId;

    if (bookingGroupId && session.payment_status === "paid") {
      const { completeBookingGroupPaymentFromStripeWebhook } = await import(
        "@/lib/booking/stripe-group-payment-complete"
      );
      const result = await completeBookingGroupPaymentFromStripeWebhook({
        bookingGroupId,
        stripeSessionId: session.id,
        paymentMethodId: session.metadata?.paymentMethodId,
      });
      if (!result.ok) {
        console.error("[stripe/webhook] group verify failed:", result.reason, bookingGroupId);
      }
    } else if (bookingId && session.payment_status === "paid") {
      if (session.metadata?.checkoutBalance === "1" && session.metadata.paymentId) {
        const { markCheckoutBalancePaid } = await import("@/lib/checkout/balance-payment");
        const { prisma } = await import("@/lib/prisma");
        const payment = await prisma.payment.findFirst({
          where: {
            id: session.metadata.paymentId,
            bookingId,
            stripeSessionId: session.id,
          },
        });
        if (
          payment &&
          payment.amount > 0 &&
          (session.amount_total ?? 0) >= Math.round(payment.amount * 100)
        ) {
          await markCheckoutBalancePaid(payment.id);
        } else {
          console.error("[stripe/webhook] balance payment verify failed", session.id);
        }
      } else {
        const result = await completeBookingPaymentFromStripeWebhook({
          bookingId,
          stripeSessionId: session.id,
          paymentMethodId: session.metadata?.paymentMethodId,
        });
        if (!result.ok) {
          console.error("[stripe/webhook] verify failed:", result.reason, bookingId);
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
