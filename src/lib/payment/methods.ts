import type { PaymentMethodDefinition, PaymentMethodId } from "@/lib/payment/types";
import { isOrangeMoneyCiEnabled } from "@/lib/payment/orange-money/config";
import { isWaveCiEnabled } from "@/lib/payment/wave/config";

const ALL_METHODS: PaymentMethodDefinition[] = [
  {
    id: "card_visa",
    category: "card",
    label: "Visa",
    description: "Carte Visa — paiement sécurisé Stripe",
    icon: "fa-cc-visa",
    usesStripeCheckout: true,
    usesManualFlow: false,
    brand: "visa",
  },
  {
    id: "card_mastercard",
    category: "card",
    label: "Mastercard",
    description: "Carte Mastercard — paiement sécurisé Stripe",
    icon: "fa-cc-mastercard",
    usesStripeCheckout: true,
    usesManualFlow: false,
    brand: "mastercard",
  },
  {
    id: "card_amex",
    category: "card",
    label: "American Express",
    description: "Carte Amex — paiement sécurisé Stripe",
    icon: "fa-cc-amex",
    usesStripeCheckout: true,
    usesManualFlow: false,
    brand: "amex",
  },
  {
    id: "apple_pay",
    category: "wallet",
    label: "Apple Pay",
    description: "Paiement en un geste depuis votre iPhone ou Mac",
    icon: "fa-apple-pay",
    usesStripeCheckout: true,
    usesManualFlow: false,
    brand: "apple_pay",
  },
  {
    id: "google_pay",
    category: "wallet",
    label: "Google Pay",
    description: "Portefeuille Google sur Android et Chrome",
    icon: "fa-google-pay",
    usesStripeCheckout: true,
    usesManualFlow: false,
    brand: "google_pay",
  },
  {
    id: "wave_ci",
    category: "wallet",
    label: "Wave",
    description: "Mobile money Wave — Côte d'Ivoire (XOF)",
    icon: "fa-mobile-screen-button",
    usesStripeCheckout: false,
    usesManualFlow: false,
    brand: "wave_ci",
  },
  {
    id: "orange_money_ci",
    category: "wallet",
    label: "Orange Money",
    description: "Mobile money Orange — Côte d'Ivoire (XOF)",
    icon: "fa-mobile-screen-button",
    usesStripeCheckout: false,
    usesManualFlow: false,
    brand: "orange_money_ci",
  },
  {
    id: "paypal",
    category: "wallet",
    label: "PayPal",
    description: "Compte PayPal ou carte enregistrée",
    icon: "fa-paypal",
    usesStripeCheckout: true,
    usesManualFlow: false,
    brand: "paypal",
  },
  {
    id: "crypto_btc",
    category: "alternative",
    label: "Bitcoin (BTC)",
    description: "Virement crypto — validation sous 24 h",
    icon: "fa-bitcoin",
    usesStripeCheckout: false,
    usesManualFlow: true,
    brand: "btc",
  },
  {
    id: "crypto_usdc",
    category: "alternative",
    label: "USDC",
    description: "Stablecoin USDC (réseau ERC-20)",
    icon: "fa-coins",
    usesStripeCheckout: false,
    usesManualFlow: true,
    brand: "usdc",
  },
  {
    id: "bank_transfer",
    category: "alternative",
    label: "Virement bancaire",
    description: "SEPA / virement local avec référence unique",
    icon: "fa-building-columns",
    usesStripeCheckout: false,
    usesManualFlow: true,
    brand: "sepa",
  },
  {
    id: "installment_2",
    category: "installment",
    label: "Payer en 2 fois",
    description: "Échelonnement sans frais (sous réserve d'éligibilité)",
    icon: "fa-calendar-days",
    usesStripeCheckout: true,
    usesManualFlow: false,
    installmentCount: 2,
  },
  {
    id: "installment_3",
    category: "installment",
    label: "Payer en 3 fois",
    description: "3 mensualités — Klarna / Alma via Stripe",
    icon: "fa-calendar-week",
    usesStripeCheckout: true,
    usesManualFlow: false,
    installmentCount: 3,
  },
  {
    id: "installment_4",
    category: "installment",
    label: "Payer en 4 fois",
    description: "4 mensualités — partenaires BNPL Stripe",
    icon: "fa-calendar",
    usesStripeCheckout: true,
    usesManualFlow: false,
    installmentCount: 4,
  },
];

function envFlag(name: string, defaultValue = true): boolean {
  const raw = process.env[name];
  if (raw == null || raw === "") return defaultValue;
  return raw === "1" || raw.toLowerCase() === "true";
}

export function isPaymentMethodEnabled(method: PaymentMethodDefinition): boolean {
  if (method.usesStripeCheckout && !process.env.STRIPE_SECRET_KEY?.trim()) {
    return false;
  }
  if (method.id.startsWith("crypto_")) {
    return envFlag("PAYMENT_CRYPTO_ENABLED", true);
  }
  if (method.id === "bank_transfer") {
    return envFlag("PAYMENT_BANK_TRANSFER_ENABLED", true);
  }
  if (method.category === "installment") {
    return envFlag("PAYMENT_INSTALLMENTS_ENABLED", true);
  }
  if (method.id === "paypal") {
    return envFlag("PAYMENT_PAYPAL_ENABLED", true);
  }
  if (method.id === "wave_ci") {
    return isWaveCiEnabled();
  }
  if (method.id === "orange_money_ci") {
    return isOrangeMoneyCiEnabled();
  }
  return true;
}

const CHECKOUT_PAYMENT_IDS = new Set<PaymentMethodId>([
  "card_visa",
  "card_mastercard",
  "wave_ci",
  "orange_money_ci",
]);

export function listPaymentMethods(): PaymentMethodDefinition[] {
  return ALL_METHODS.filter((m) => CHECKOUT_PAYMENT_IDS.has(m.id) && isPaymentMethodEnabled(m));
}

export function getPaymentMethod(id: PaymentMethodId): PaymentMethodDefinition | undefined {
  const method = ALL_METHODS.find((m) => m.id === id);
  if (!method || !isPaymentMethodEnabled(method)) return undefined;
  return method;
}

/** Ordre d’affichage : une seule rangée logo (mobile money + cartes). */
const CHECKOUT_METHOD_ORDER: PaymentMethodId[] = [
  "wave_ci",
  "orange_money_ci",
  "card_visa",
  "card_mastercard",
];

export type CheckoutPaymentGroupKey = "checkout";

export function listCheckoutPaymentGroups(): {
  key: CheckoutPaymentGroupKey;
  title: string;
  methods: PaymentMethodDefinition[];
}[] {
  const enabled = new Map(listPaymentMethods().map((m) => [m.id, m]));
  const methods = CHECKOUT_METHOD_ORDER.map((id) => enabled.get(id)).filter(
    (m): m is PaymentMethodDefinition => Boolean(m),
  );
  if (methods.length === 0) return [];
  return [{ key: "checkout", title: "Moyens de paiement", methods }];
}
