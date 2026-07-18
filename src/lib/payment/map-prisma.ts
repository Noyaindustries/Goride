import { PaymentMethod } from "@prisma/client";
import type { PaymentMethodId } from "@/lib/payment/types";

export function mapMethodIdToPrisma(methodId: PaymentMethodId): {
  method: PaymentMethod;
  methodDetail: string;
  installmentCount?: number;
} {
  if (methodId.startsWith("installment_")) {
    const count = Number(methodId.split("_")[1]);
    return {
      method: PaymentMethod.installment,
      methodDetail: methodId,
      installmentCount: Number.isFinite(count) ? count : undefined,
    };
  }
  if (methodId.startsWith("crypto_")) {
    return { method: PaymentMethod.crypto, methodDetail: methodId.replace("crypto_", "") };
  }
  if (methodId === "bank_transfer") {
    return { method: PaymentMethod.virement, methodDetail: "sepa" };
  }
  if (methodId === "paypal") {
    return { method: PaymentMethod.paypal, methodDetail: "paypal" };
  }
  if (methodId === "apple_pay" || methodId === "google_pay") {
    return { method: PaymentMethod.wallet, methodDetail: methodId };
  }
  if (methodId === "wave_ci") {
    return { method: PaymentMethod.wallet, methodDetail: "wave_ci" };
  }
  if (methodId === "orange_money_ci") {
    return { method: PaymentMethod.wallet, methodDetail: "orange_money_ci" };
  }
  return {
    method: PaymentMethod.carte,
    methodDetail: methodId.replace("card_", ""),
  };
}
