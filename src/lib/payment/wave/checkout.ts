import { PaymentStatus } from "@prisma/client";
import { canInitiateBookingPayment } from "@/lib/booking/admin-validation";
import { mapMethodIdToPrisma } from "@/lib/payment/map-prisma";
import { buildPaymentReference } from "@/lib/payment/manual-instructions";
import type { CheckoutResult } from "@/lib/payment/types";
import { createWaveCheckoutSession } from "@/lib/payment/wave/client";
import {
  isWaveApiConfigured,
  waveClientReferenceBooking,
  waveClientReferenceGroup,
} from "@/lib/payment/wave/config";
import { prisma } from "@/lib/prisma";

type BookingForWaveCheckout = {
  id: string;
  userId: string;
  status: import("@prisma/client").BookingStatus;
  confirmationType: string | null;
  adminValidatedAt: Date | null;
  totalPrice: number;
  currency: string;
};

function waveCurrency(currency: string): string {
  if (currency === "XOF" || currency === "XAF") return currency;
  throw new Error("Wave CI accepte uniquement les paiements en XOF.");
}

function waveRedirectUrls(siteUrl: string, bookingId: string) {
  const base = siteUrl.replace(/\/+$/, "");
  return {
    successUrl: `${base}/compte/reservations?wave_success=1&bookingId=${encodeURIComponent(bookingId)}`,
    errorUrl: `${base}/compte/reservations?wave_cancel=1&bookingId=${encodeURIComponent(bookingId)}`,
  };
}

function waveGroupRedirectUrls(siteUrl: string, bookingGroupId: string) {
  const base = siteUrl.replace(/\/+$/, "");
  return {
    successUrl: `${base}/compte/reservations?wave_success=1&group=${encodeURIComponent(bookingGroupId)}`,
    errorUrl: `${base}/compte/reservations?wave_cancel=1&group=${encodeURIComponent(bookingGroupId)}`,
  };
}

export async function initiateWaveBookingCheckout(params: {
  booking: BookingForWaveCheckout;
  depositAmount: number;
  siteUrl: string;
  reference: string;
}): Promise<CheckoutResult> {
  if (!isWaveApiConfigured()) {
    throw new Error("Wave CI API non configurée (WAVE_API_KEY).");
  }

  if (!canInitiateBookingPayment(params.booking)) {
    throw new Error("Cette réservation ne peut pas être payée.");
  }

  const currency = waveCurrency(params.booking.currency);
  const mapped = mapMethodIdToPrisma("wave_ci");
  const clientReference = waveClientReferenceBooking(params.booking.id);
  const { successUrl, errorUrl } = waveRedirectUrls(params.siteUrl, params.booking.id);

  const session = await createWaveCheckoutSession({
    amount: params.depositAmount,
    currency,
    clientReference,
    successUrl,
    errorUrl,
  });

  const existingPending = await prisma.payment.findFirst({
    where: { bookingId: params.booking.id, status: PaymentStatus.en_attente },
  });

  const payment = existingPending
    ? await prisma.payment.update({
        where: { id: existingPending.id },
        data: {
          amount: params.depositAmount,
          method: mapped.method,
          methodDetail: mapped.methodDetail,
          paymentReference: params.reference,
          stripeSessionId: session.id,
        },
      })
    : await prisma.payment.create({
        data: {
          bookingId: params.booking.id,
          userId: params.booking.userId,
          amount: params.depositAmount,
          currency: params.booking.currency,
          status: PaymentStatus.en_attente,
          method: mapped.method,
          methodDetail: mapped.methodDetail,
          paymentReference: params.reference,
          stripeSessionId: session.id,
        },
      });

  return {
    type: "wave",
    url: session.wave_launch_url,
    sessionId: session.id,
    paymentId: payment.id,
  };
}

export async function initiateWaveGroupCheckout(params: {
  bookingGroupId: string;
  userId: string;
  siteUrl: string;
  reference: string;
  currency: string;
  depositByBooking: { bookingId: string; amount: number }[];
}): Promise<CheckoutResult> {
  if (!isWaveApiConfigured()) {
    throw new Error("Wave CI API non configurée (WAVE_API_KEY).");
  }

  const currency = waveCurrency(params.currency);
  const mapped = mapMethodIdToPrisma("wave_ci");
  const clientReference = waveClientReferenceGroup(params.bookingGroupId);
  const totalDeposit = params.depositByBooking.reduce((sum, row) => sum + row.amount, 0);
  const { successUrl, errorUrl } = waveGroupRedirectUrls(params.siteUrl, params.bookingGroupId);

  const session = await createWaveCheckoutSession({
    amount: totalDeposit,
    currency,
    clientReference,
    successUrl,
    errorUrl,
  });

  for (const row of params.depositByBooking) {
    const existingPending = await prisma.payment.findFirst({
      where: { bookingId: row.bookingId, status: PaymentStatus.en_attente },
    });
    if (existingPending) {
      await prisma.payment.delete({ where: { id: existingPending.id } });
    }

    await prisma.payment.create({
      data: {
        bookingId: row.bookingId,
        userId: params.userId,
        amount: row.amount,
        currency: params.currency,
        status: PaymentStatus.en_attente,
        method: mapped.method,
        methodDetail: mapped.methodDetail,
        paymentReference: `${params.reference}-${row.bookingId.slice(-4)}`,
        stripeSessionId: session.id,
      },
    });
  }

  return {
    type: "wave",
    url: session.wave_launch_url,
    sessionId: session.id,
    paymentId: params.depositByBooking[0]?.bookingId ?? "",
  };
}

export { buildPaymentReference };
