import { BookingStatus, PaymentStatus } from "@prisma/client";
import Stripe from "stripe";
import { canInitiateBookingPayment } from "@/lib/booking/admin-validation";
import { computeDepositAmount } from "@/lib/payment/checkout";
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
import { initiateOrangeMoneyGroupCheckout } from "@/lib/payment/orange-money/checkout";
import { initiateWaveGroupCheckout } from "@/lib/payment/wave/checkout";
import { prisma } from "@/lib/prisma";

export async function initiateBookingGroupCheckout(params: {
  bookingGroupId: string;
  userId: string;
  methodId: PaymentMethodId;
  siteUrl: string;
}): Promise<CheckoutResult> {
  const method = getPaymentMethod(params.methodId);
  if (!method) {
    throw new Error("Mode de paiement indisponible.");
  }

  const bookings = await prisma.booking.findMany({
    where: { bookingGroupId: params.bookingGroupId, userId: params.userId },
    include: { vehicle: true },
    orderBy: { createdAt: "asc" },
  });

  if (bookings.length < 2) {
    throw new Error("Réservation groupée introuvable.");
  }

  for (const booking of bookings) {
    if (!canInitiateBookingPayment(booking)) {
      throw new Error(
        `La réservation ${booking.vehicle.brand} ${booking.vehicle.model} ne peut pas être payée dans l'état actuel.`,
      );
    }
  }

  const depositRate = await getDepositRate();
  const depositPercent = Math.round(depositRate * 100);
  const currency = bookings[0].currency;
  let totalDeposit = 0;
  const depositByBooking: { bookingId: string; amount: number; label: string }[] = [];

  for (const booking of bookings) {
    const amount = Math.ceil(booking.totalPrice * depositRate);
    totalDeposit += amount;
    depositByBooking.push({
      bookingId: booking.id,
      amount,
      label: `${booking.vehicle.brand} ${booking.vehicle.model}`,
    });
  }

  const bookingIds = bookings.map((b) => b.id).join(",");
  const reference = buildPaymentReference(bookings[0].id);

  const waveManualOnly =
    params.methodId === "wave_ci" && canUseWaveManualCheckout();
  const orangeManualOnly =
    params.methodId === "orange_money_ci" && canUseOrangeMoneyManualCheckout();

  if (params.methodId === "wave_ci" && isWaveApiConfigured()) {
    return initiateWaveGroupCheckout({
      bookingGroupId: params.bookingGroupId,
      userId: params.userId,
      siteUrl: params.siteUrl,
      reference,
      currency,
      depositByBooking: depositByBooking.map((row) => ({
        bookingId: row.bookingId,
        amount: row.amount,
      })),
    });
  }

  if (params.methodId === "orange_money_ci" && isOrangeMoneyApiConfigured()) {
    return initiateOrangeMoneyGroupCheckout({
      bookingGroupId: params.bookingGroupId,
      userId: params.userId,
      siteUrl: params.siteUrl,
      reference,
      currency,
      depositByBooking: depositByBooking.map((row) => ({
        bookingId: row.bookingId,
        amount: row.amount,
      })),
    });
  }

  if (method.usesManualFlow || waveManualOnly || orangeManualOnly) {
    const instructions = buildManualInstructions({
      methodId: params.methodId,
      reference,
      amount: totalDeposit,
      currency,
    });

    for (const row of depositByBooking) {
      const existingPending = await prisma.payment.findFirst({
        where: { bookingId: row.bookingId, status: PaymentStatus.en_attente },
      });
      if (existingPending) {
        await prisma.payment.delete({ where: { id: existingPending.id } });
      }
      const mapped = mapMethodIdToPrisma(params.methodId);
      await prisma.payment.create({
        data: {
          bookingId: row.bookingId,
          userId: params.userId,
          amount: row.amount,
          currency,
          status: PaymentStatus.en_attente,
          method: mapped.method,
          methodDetail: mapped.methodDetail,
          installmentCount: mapped.installmentCount,
          paymentReference: `${reference}-${row.bookingId.slice(-4)}`,
        },
      });
    }

    return {
      type: "manual",
      paymentId: bookings[0].id,
      reference,
      methodId: params.methodId,
      instructions,
      redirectUrl: `${params.siteUrl}/compte/reservations?group=${params.bookingGroupId}&manual_payment=1`,
    };
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) {
    throw new Error("STRIPE_SECRET_KEY non configurée.");
  }

  const stripe = new Stripe(stripeKey);
  const line_items = depositByBooking.map((row) => ({
    price_data: {
      currency: currency.toLowerCase(),
      unit_amount: Math.round(row.amount * 100),
      product_data: {
        name: `Acompte (${depositPercent} %) — ${row.label}`,
        description: `Réservation groupée GoRide`,
      },
    },
    quantity: 1,
  }));

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items,
    metadata: {
      bookingGroupId: params.bookingGroupId,
      bookingIds,
      paymentMethodId: params.methodId,
      depositAmount: String(totalDeposit),
      installmentCount: method.installmentCount ? String(method.installmentCount) : "",
    },
    success_url: `${params.siteUrl}/compte/reservations?group=${params.bookingGroupId}&paid=1`,
    cancel_url: `${params.siteUrl}/compte/reservations?group=${params.bookingGroupId}&cancelled=1`,
  });

  if (!session.url) {
    throw new Error("Impossible de créer la session de paiement.");
  }

  return { type: "stripe", url: session.url, sessionId: session.id };
}
