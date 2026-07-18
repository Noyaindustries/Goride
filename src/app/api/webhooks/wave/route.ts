import { NextRequest, NextResponse } from "next/server";
import { completeBookingGroupPaymentFromWaveWebhook } from "@/lib/booking/wave-group-payment-complete";
import { completeBookingPaymentFromWaveWebhook } from "@/lib/booking/wave-payment-complete";
import { parseWaveClientReference } from "@/lib/payment/wave/config";
import {
  parseWaveWebhookEvent,
  verifyWaveWebhookBearer,
  verifyWaveWebhookSignature,
} from "@/lib/payment/wave/webhook";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const waveSignature = request.headers.get("Wave-Signature");
  const authHeader = request.headers.get("Authorization");

  const signatureOk = verifyWaveWebhookSignature(rawBody, waveSignature);
  const bearerOk = verifyWaveWebhookBearer(authHeader);
  if (!signatureOk && !bearerOk) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  const event = parseWaveWebhookEvent(rawBody);
  if (!event) {
    return NextResponse.json({ error: "Payload invalide" }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  const session = event.data;
  if (session.payment_status !== "succeeded" || session.checkout_status !== "complete") {
    return NextResponse.json({ received: true });
  }

  const parsed = parseWaveClientReference(session.client_reference);
  if (!parsed) {
    console.error("[wave/webhook] client_reference invalide", session.client_reference);
    return NextResponse.json({ received: true });
  }

  if (parsed.kind === "group") {
    const result = await completeBookingGroupPaymentFromWaveWebhook({
      bookingGroupId: parsed.bookingGroupId,
      waveSessionId: session.id,
    });
    if (!result.ok) {
      console.error("[wave/webhook] group verify failed:", result.reason, parsed.bookingGroupId);
    }
  } else {
    const result = await completeBookingPaymentFromWaveWebhook({
      bookingId: parsed.bookingId,
      waveSessionId: session.id,
    });
    if (!result.ok) {
      console.error("[wave/webhook] verify failed:", result.reason, parsed.bookingId);
    }
  }

  return NextResponse.json({ received: true });
}
