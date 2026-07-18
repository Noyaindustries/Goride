import { BookingStatus, PaymentStatus } from "@prisma/client";
import { canInitiateBookingPayment } from "@/lib/booking/admin-validation";
import Stripe from "stripe";
import { getDepositRate } from "@/lib/admin/platform-config";
import { mapMethodIdToPrisma } from "@/lib/payment/map-prisma";
import { buildManualInstructions, buildPaymentReference } from "@/lib/payment/manual-instructions";
import { getPaymentMethod } from "@/lib/payment/methods";
import type { CheckoutResult, PaymentMethodId } from "@/lib/payment/types";
import {
  canUseWaveManualCheckout,
  isWaveApiConfigured,
} from "@/lib/payment/wave/config";
import {
  canUseOrangeMoneyManualCheckout,
  isOrangeMoneyApiConfigured,
} from "@/lib/payment/orange-money/config";
import { initiateOrangeMoneyBookingCheckout } from "@/lib/payment/orange-money/checkout";
import { initiateWaveBookingCheckout } from "@/lib/payment/wave/checkout";
import { prisma } from "@/lib/prisma";

type BookingForCheckout = {
  id: string;
  userId: string;
  status: BookingStatus;
  confirmationType: string | null;
  adminValidatedAt: Date | null;
  totalPrice: number;
  currency: string;
  vehicle: { brand: string; model: string };
};

export async function computeDepositAmount(totalPrice: number): Promise<number> {
  const rate = await getDepositRate();
  return Math.ceil(totalPrice * rate);
}

export async function initiateBookingCheckout(params: {
  booking: BookingForCheckout;
  methodId: PaymentMethodId;
  siteUrl: string;
}): Promise<CheckoutResult> {
  const method = getPaymentMethod(params.methodId);
  if (!method) {
    throw new Error("Mode de paiement indisponible.");
  }

  if (!canInitiateBookingPayment(params.booking)) {
    if (
      params.booking.status === BookingStatus.en_attente &&
      params.booking.confirmationType === "validated" &&
      !params.booking.adminValidatedAt
    ) {
      throw new Error("Cette réservation doit d'abord être validée par l'agence.");
    }
    throw new Error("Cette réservation a déjà été traitée.");
  }

  const depositRate = await getDepositRate();
  const depositAmount = Math.ceil(params.booking.totalPrice * depositRate);
  const depositPercent = Math.round(depositRate * 100);
  const mapped = mapMethodIdToPrisma(params.methodId);
  const reference = buildPaymentReference(params.booking.id);

  const existingPending = await prisma.payment.findFirst({
    where: {
      bookingId: params.booking.id,
      status: PaymentStatus.en_attente,
    },
  });

  const waveManualOnly =
    params.methodId === "wave_ci" && canUseWaveManualCheckout();
  const orangeManualOnly =
    params.methodId === "orange_money_ci" && canUseOrangeMoneyManualCheckout();

  if (params.methodId === "wave_ci" && isWaveApiConfigured()) {
    return initiateWaveBookingCheckout({
      booking: params.booking,
      depositAmount,
      siteUrl: params.siteUrl,
      reference,
    });
  }

  if (params.methodId === "orange_money_ci" && isOrangeMoneyApiConfigured()) {
    return initiateOrangeMoneyBookingCheckout({
      booking: params.booking,
      depositAmount,
      siteUrl: params.siteUrl,
      reference,
    });
  }

  if (existingPending && !method.usesManualFlow && !waveManualOnly && !orangeManualOnly) {
    await prisma.payment.delete({ where: { id: existingPending.id } });
  }

  if (method.usesManualFlow || waveManualOnly || orangeManualOnly) {
    const instructions = buildManualInstructions({
      methodId: params.methodId,
      reference,
      amount: depositAmount,
      currency: params.booking.currency,
    });

    const payment = existingPending
      ? await prisma.payment.update({
          where: { id: existingPending.id },
          data: {
            amount: depositAmount,
            method: mapped.method,
            methodDetail: mapped.methodDetail,
            installmentCount: mapped.installmentCount,
            paymentReference: reference,
          },
        })
      : await prisma.payment.create({
          data: {
            bookingId: params.booking.id,
            userId: params.booking.userId,
            amount: depositAmount,
            currency: params.booking.currency,
            status: PaymentStatus.en_attente,
            method: mapped.method,
            methodDetail: mapped.methodDetail,
            installmentCount: mapped.installmentCount,
            paymentReference: reference,
          },
        });

    return {
      type: "manual",
      paymentId: payment.id,
      reference,
      methodId: params.methodId,
      instructions,
      redirectUrl: `${params.siteUrl}/compte/reservations?manual_payment=1&paymentId=${payment.id}`,
    };
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) {
    throw new Error("STRIPE_SECRET_KEY non configurée.");
  }

  const stripe = new Stripe(stripeKey);
  const vehicleLabel = `${params.booking.vehicle.brand} ${params.booking.vehicle.model}`;

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: params.booking.currency.toLowerCase(),
          unit_amount: Math.round(depositAmount * 100),
          product_data: {
            name: `Acompte GoRide (${depositPercent} %) — ${vehicleLabel}`,
            description: `Acompte · ${method.label} · total réservation ${params.booking.totalPrice} ${params.booking.currency}`,
          },
        },
        quantity: 1,
      },
    ],
    metadata: {
      bookingId: params.booking.id,
      paymentMethodId: params.methodId,
      depositAmount: String(depositAmount),
      installmentCount: method.installmentCount ? String(method.installmentCount) : "",
    },
    success_url: `${params.siteUrl}/compte/reservations?paid=1`,
    cancel_url: `${params.siteUrl}/compte/reservations?cancelled=1`,
  });

  if (!session.url) {
    throw new Error("Impossible de créer la session de paiement.");
  }

  return { type: "stripe", url: session.url, sessionId: session.id };
}
