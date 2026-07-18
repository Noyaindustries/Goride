import { NextRequest, NextResponse } from "next/server";
import { PaymentStatus } from "@prisma/client";
import { completeBookingGroupPaymentFromOrangeMoneyWebhook } from "@/lib/booking/orange-money-group-payment-complete";
import { completeBookingPaymentFromOrangeMoneyWebhook } from "@/lib/booking/orange-money-payment-complete";
import { parseOrangeOrderId } from "@/lib/payment/orange-money/config";
import {
  parseOrangeMoneyWebhookPayload,
  verifyOrangeNotifToken,
} from "@/lib/payment/orange-money/webhook";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const payload = parseOrangeMoneyWebhookPayload(rawBody);
  if (!payload?.order_id || !payload.pay_token) {
    return NextResponse.json({ received: true });
  }

  if (payload.status !== "SUCCESS") {
    return NextResponse.json({ received: true });
  }

  const parsed = parseOrangeOrderId(payload.order_id);
  if (!parsed) {
    console.error("[orange-money/webhook] order_id invalide", payload.order_id);
    return NextResponse.json({ received: true });
  }

  if (parsed.kind === "booking") {
    const pending = await prisma.payment.findFirst({
      where: {
        bookingId: parsed.bookingId,
        stripeSessionId: payload.pay_token,
        status: PaymentStatus.en_attente,
      },
      select: { paymentReference: true },
    });
    if (!verifyOrangeNotifToken(payload, pending?.paymentReference)) {
      console.error("[orange-money/webhook] notif_token invalide", parsed.bookingId);
      return NextResponse.json({ received: true });
    }

    const result = await completeBookingPaymentFromOrangeMoneyWebhook({
      bookingId: parsed.bookingId,
      payToken: payload.pay_token,
    });
    if (!result.ok) {
      console.error("[orange-money/webhook] verify failed:", result.reason, parsed.bookingId);
    }
  } else {
    const bookings = await prisma.booking.findMany({
      where: { bookingGroupId: parsed.bookingGroupId },
      select: { id: true },
    });
    const pending = await prisma.payment.findFirst({
      where: {
        bookingId: { in: bookings.map((b) => b.id) },
        stripeSessionId: payload.pay_token,
        status: PaymentStatus.en_attente,
      },
      select: { paymentReference: true },
    });
    if (!verifyOrangeNotifToken(payload, pending?.paymentReference)) {
      console.error("[orange-money/webhook] notif_token invalide", parsed.bookingGroupId);
      return NextResponse.json({ received: true });
    }

    const result = await completeBookingGroupPaymentFromOrangeMoneyWebhook({
      bookingGroupId: parsed.bookingGroupId,
      payToken: payload.pay_token,
    });
    if (!result.ok) {
      console.error("[orange-money/webhook] group verify failed:", result.reason, parsed.bookingGroupId);
    }
  }

  return NextResponse.json({ received: true });
}
