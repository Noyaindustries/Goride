import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { initiateBookingCheckout } from "@/lib/payment/checkout";
import type { PaymentMethodId } from "@/lib/payment/types";
import { prisma } from "@/lib/prisma";

/** @deprecated Préférer POST /api/payment/checkout — conservé pour compatibilité. */
export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const { bookingId, paymentMethodId } = await request.json();

    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, userId: user.id },
      include: { vehicle: true },
    });

    if (!booking) {
      return NextResponse.json({ error: "Réservation introuvable" }, { status: 404 });
    }

    const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";
    const result = await initiateBookingCheckout({
      booking,
      methodId: (paymentMethodId as PaymentMethodId) ?? "card_visa",
      siteUrl,
    });

    if (result.type === "stripe") {
      return NextResponse.json({ url: result.url, sessionId: result.sessionId });
    }

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur Stripe";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
