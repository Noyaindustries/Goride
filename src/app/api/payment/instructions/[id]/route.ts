import { NextResponse } from "next/server";
import { PaymentStatus } from "@prisma/client";
import { requireCurrentUser } from "@/lib/auth";
import { buildManualInstructions } from "@/lib/payment/manual-instructions";
import { getPaymentMethod } from "@/lib/payment/methods";
import type { PaymentMethodId } from "@/lib/payment/types";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id } = await params;

    const payment = await prisma.payment.findFirst({
      where: { id, userId: user.id },
    });

    if (!payment) {
      return NextResponse.json({ error: "Paiement introuvable." }, { status: 404 });
    }

    if (payment.status !== PaymentStatus.en_attente || !payment.paymentReference) {
      return NextResponse.json({ error: "Paiement déjà traité." }, { status: 400 });
    }

    const methodId = resolveMethodIdFromPayment(payment.methodDetail, payment.installmentCount);
    const method = getPaymentMethod(methodId);
    if (!method?.usesManualFlow) {
      return NextResponse.json({ error: "Instructions non applicables." }, { status: 400 });
    }

    const instructions = buildManualInstructions({
      methodId,
      reference: payment.paymentReference,
      amount: payment.amount,
      currency: payment.currency,
    });

    return NextResponse.json({
      paymentId: payment.id,
      bookingId: payment.bookingId,
      status: payment.status,
      instructions,
    });
  } catch {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
}

function resolveMethodIdFromPayment(
  methodDetail: string | null,
  installmentCount: number | null,
): PaymentMethodId {
  if (installmentCount && installmentCount >= 2 && installmentCount <= 4) {
    return `installment_${installmentCount}` as PaymentMethodId;
  }
  if (methodDetail === "btc") return "crypto_btc";
  if (methodDetail === "usdc") return "crypto_usdc";
  if (methodDetail === "sepa") return "bank_transfer";
  if (methodDetail === "paypal") return "paypal";
  if (methodDetail === "apple_pay") return "apple_pay";
  if (methodDetail === "google_pay") return "google_pay";
  return "bank_transfer";
}
