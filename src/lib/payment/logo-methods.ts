import type { PaymentMethodDefinition } from "@/lib/payment/types";

export type PaymentLogoBrand =
  | "wave_ci"
  | "orange_money_ci"
  | "visa"
  | "mastercard";

const LOGO_ONLY_IDS = new Set([
  "wave_ci",
  "orange_money_ci",
  "card_visa",
  "card_mastercard",
]);

export function isLogoOnlyPaymentMethod(method: PaymentMethodDefinition): boolean {
  return LOGO_ONLY_IDS.has(method.id);
}

export function paymentLogoBrand(method: PaymentMethodDefinition): PaymentLogoBrand {
  if (method.id === "wave_ci" || method.brand === "wave_ci") return "wave_ci";
  if (method.id === "orange_money_ci" || method.brand === "orange_money_ci") {
    return "orange_money_ci";
  }
  if (method.id === "card_mastercard" || method.brand === "mastercard") {
    return "mastercard";
  }
  return "visa";
}

export function paymentLogoImageSrc(brand: PaymentLogoBrand): string | null {
  if (brand === "wave_ci") return "/payment/wave-ci.png?v=10";
  if (brand === "orange_money_ci") return "/payment/orange-money-ci.png";
  return null;
}
