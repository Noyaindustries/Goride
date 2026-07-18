import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { initiateCheckoutBalancePayment } from "@/lib/checkout/balance-payment";
import type { PaymentMethodId } from "@/lib/payment/types";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id } = await params;
    const body = (await request.json().catch(() => ({}))) as { paymentMethodId?: string };
    const siteUrl = process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

    const result = await initiateCheckoutBalancePayment({
      bookingId: id,
      userId: user.id,
      paymentMethodId: body.paymentMethodId as PaymentMethodId | undefined,
      siteUrl,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Paiement impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
