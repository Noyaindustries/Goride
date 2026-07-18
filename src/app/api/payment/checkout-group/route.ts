import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { initiateBookingGroupCheckout } from "@/lib/payment/group-checkout";
import type { PaymentMethodId } from "@/lib/payment/types";

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as {
      bookingGroupId?: string;
      paymentMethodId?: PaymentMethodId;
    };

    const { bookingGroupId, paymentMethodId = "card_visa" } = body;
    if (!bookingGroupId) {
      return NextResponse.json({ error: "bookingGroupId requis." }, { status: 400 });
    }

    const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";
    const result = await initiateBookingGroupCheckout({
      bookingGroupId,
      userId: user.id,
      methodId: paymentMethodId,
      siteUrl,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur de paiement";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
