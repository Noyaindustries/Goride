import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { initiateBookingCheckout } from "@/lib/payment/checkout";
import type { PaymentMethodId } from "@/lib/payment/types";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as {
      bookingId?: string;
      paymentMethodId?: PaymentMethodId;
    };

    const { bookingId, paymentMethodId = "card_visa" } = body;

    if (!bookingId) {
      return NextResponse.json({ error: "bookingId requis." }, { status: 400 });
    }

    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, userId: user.id },
      include: { vehicle: true },
    });

    if (!booking) {
      return NextResponse.json({ error: "Réservation introuvable." }, { status: 404 });
    }

    const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";
    const result = await initiateBookingCheckout({
      booking,
      methodId: paymentMethodId,
      siteUrl,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur de paiement";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
