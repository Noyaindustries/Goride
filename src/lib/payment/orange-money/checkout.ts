import { PaymentStatus } from "@prisma/client";
import { canInitiateBookingPayment } from "@/lib/booking/admin-validation";
import { mapMethodIdToPrisma } from "@/lib/payment/map-prisma";
import { buildPaymentReference } from "@/lib/payment/manual-instructions";
import type { CheckoutResult } from "@/lib/payment/types";
import { createOrangeWebPayment } from "@/lib/payment/orange-money/client";
import {
  isOrangeMoneyApiConfigured,
  orangeOrderIdBooking,
  orangeOrderIdGroup,
  orangeWebpayCurrency,
} from "@/lib/payment/orange-money/config";
import { prisma } from "@/lib/prisma";

type BookingForOrangeCheckout = {
  id: string;
  userId: string;
  status: import("@prisma/client").BookingStatus;
  confirmationType: string | null;
  adminValidatedAt: Date | null;
  totalPrice: number;
  currency: string;
};

function redirectUrls(siteUrl: string, bookingId: string) {
  const base = siteUrl.replace(/\/+$/, "");
  return {
    returnUrl: `${base}/compte/reservations?orange_success=1&bookingId=${encodeURIComponent(bookingId)}`,
    cancelUrl: `${base}/compte/reservations?orange_cancel=1&bookingId=${encodeURIComponent(bookingId)}`,
    notifUrl: `${base}/api/webhooks/orange-money`,
  };
}

function groupRedirectUrls(siteUrl: string, bookingGroupId: string) {
  const base = siteUrl.replace(/\/+$/, "");
  return {
    returnUrl: `${base}/compte/reservations?orange_success=1&group=${encodeURIComponent(bookingGroupId)}`,
    cancelUrl: `${base}/compte/reservations?orange_cancel=1&group=${encodeURIComponent(bookingGroupId)}`,
    notifUrl: `${base}/api/webhooks/orange-money`,
  };
}

export async function initiateOrangeMoneyBookingCheckout(params: {
  booking: BookingForOrangeCheckout;
  depositAmount: number;
  siteUrl: string;
  reference: string;
}): Promise<CheckoutResult> {
  if (!isOrangeMoneyApiConfigured()) {
    throw new Error("Orange Money API non configurée.");
  }

  if (!canInitiateBookingPayment(params.booking)) {
    throw new Error("Cette réservation ne peut pas être payée.");
  }

  const orderId = orangeOrderIdBooking(params.booking.id);
  const currency = orangeWebpayCurrency(params.booking.currency);
  const mapped = mapMethodIdToPrisma("orange_money_ci");
  const urls = redirectUrls(params.siteUrl, params.booking.id);

  const session = await createOrangeWebPayment({
    orderId,
    amount: params.depositAmount,
    currency,
    returnUrl: urls.returnUrl,
    cancelUrl: urls.cancelUrl,
    notifUrl: urls.notifUrl,
    reference: params.reference,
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
          paymentReference: session.notif_token
            ? `${params.reference}|om-notif:${session.notif_token}`
            : params.reference,
          stripeSessionId: session.pay_token,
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
          paymentReference: session.notif_token
            ? `${params.reference}|om-notif:${session.notif_token}`
            : params.reference,
          stripeSessionId: session.pay_token,
        },
      });

  return {
    type: "orange_money",
    url: session.payment_url,
    sessionId: session.pay_token,
    paymentId: payment.id,
  };
}

export async function initiateOrangeMoneyGroupCheckout(params: {
  bookingGroupId: string;
  userId: string;
  siteUrl: string;
  reference: string;
  currency: string;
  depositByBooking: { bookingId: string; amount: number }[];
}): Promise<CheckoutResult> {
  if (!isOrangeMoneyApiConfigured()) {
    throw new Error("Orange Money API non configurée.");
  }

  const orderId = orangeOrderIdGroup(params.bookingGroupId);
  const currency = orangeWebpayCurrency(params.currency);
  const mapped = mapMethodIdToPrisma("orange_money_ci");
  const totalDeposit = params.depositByBooking.reduce((sum, row) => sum + row.amount, 0);
  const urls = groupRedirectUrls(params.siteUrl, params.bookingGroupId);

  const session = await createOrangeWebPayment({
    orderId,
    amount: totalDeposit,
    currency,
    returnUrl: urls.returnUrl,
    cancelUrl: urls.cancelUrl,
    notifUrl: urls.notifUrl,
    reference: params.reference,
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
        paymentReference: session.notif_token
          ? `${params.reference}-${row.bookingId.slice(-4)}|om-notif:${session.notif_token}`
          : `${params.reference}-${row.bookingId.slice(-4)}`,
        stripeSessionId: session.pay_token,
      },
    });
  }

  return {
    type: "orange_money",
    url: session.payment_url,
    sessionId: session.pay_token,
    paymentId: params.depositByBooking[0]?.bookingId ?? "",
  };
}

export { buildPaymentReference };
