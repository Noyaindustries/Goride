export type PaymentMethodCategory = "card" | "wallet" | "alternative" | "installment";

export type PaymentMethodId =
  | "card_visa"
  | "card_mastercard"
  | "card_amex"
  | "apple_pay"
  | "google_pay"
  | "paypal"
  | "crypto_btc"
  | "crypto_usdc"
  | "bank_transfer"
  | "wave_ci"
  | "orange_money_ci"
  | "installment_2"
  | "installment_3"
  | "installment_4";

export type PaymentMethodDefinition = {
  id: PaymentMethodId;
  category: PaymentMethodCategory;
  label: string;
  description: string;
  icon: string;
  /** Paiement via Stripe Checkout (cartes, wallets, BNPL). */
  usesStripeCheckout: boolean;
  /** Instructions manuelles (virement, crypto). */
  usesManualFlow: boolean;
  installmentCount?: number;
  brand?: string;
};

export type CheckoutResult =
  | { type: "stripe"; url: string; sessionId: string }
  | {
      type: "wave";
      url: string;
      sessionId: string;
      paymentId: string;
    }
  | {
      type: "orange_money";
      url: string;
      sessionId: string;
      paymentId: string;
    }
  | {
      type: "manual";
      paymentId: string;
      reference: string;
      methodId: PaymentMethodId;
      instructions: ManualPaymentInstructions;
      redirectUrl: string;
    };

export type ManualPaymentInstructions = {
  title: string;
  lines: string[];
  reference: string;
  amount: number;
  currency: string;
  expiresAt?: string;
};

export function isHostedPaymentRedirect(
  result: CheckoutResult,
): result is Extract<CheckoutResult, { type: "stripe" | "wave" | "orange_money" }> {
  return (
    result.type === "stripe" || result.type === "wave" || result.type === "orange_money"
  );
}
