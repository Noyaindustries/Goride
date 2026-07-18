import type { CheckoutResult, PaymentMethodId } from "@/lib/payment/types";

export async function startBookingPayment(
  bookingId: string,
  paymentMethodId: PaymentMethodId,
): Promise<CheckoutResult> {
  const res = await fetch("/api/payment/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bookingId, paymentMethodId }),
  });
  const data = (await res.json()) as CheckoutResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? "Paiement impossible.");
  }
  return data;
}

export async function startBookingGroupPayment(
  bookingGroupId: string,
  paymentMethodId: PaymentMethodId,
): Promise<CheckoutResult> {
  const res = await fetch("/api/payment/checkout-group", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bookingGroupId, paymentMethodId }),
  });
  const data = (await res.json()) as CheckoutResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? "Paiement impossible.");
  }
  return data;
}
