export const ORANGE_API_BASE = "https://api.orange.com";

export function getOrangeClientId(): string | null {
  return process.env.ORANGE_MONEY_CLIENT_ID?.trim() || null;
}

export function getOrangeClientSecret(): string | null {
  return process.env.ORANGE_MONEY_CLIENT_SECRET?.trim() || null;
}

export function getOrangeMerchantKey(): string | null {
  return process.env.ORANGE_MONEY_MERCHANT_KEY?.trim() || null;
}

/** dev (sandbox OUV) | ci (production Côte d'Ivoire XOF) */
export function getOrangeWebpayEnv(): "dev" | "ci" {
  const raw = process.env.ORANGE_MONEY_WEBPAY_ENV?.trim().toLowerCase();
  if (raw === "ci" || raw === "prod" || raw === "production") return "ci";
  return "dev";
}

export function isOrangeMoneyApiConfigured(): boolean {
  return Boolean(getOrangeClientId() && getOrangeClientSecret() && getOrangeMerchantKey());
}

export function isOrangeMoneyManualConfigured(): boolean {
  return Boolean(process.env.PAYMENT_ORANGE_MONEY_CI_MERCHANT_PHONE?.trim());
}

/** Affichage dans le sélecteur de paiement (indépendant des clés API). */
export function isOrangeMoneyCiEnabled(): boolean {
  return envFlag("PAYMENT_ORANGE_MONEY_CI_ENABLED", true);
}

/** Flux manuel (transfert + référence) sans API Orange WebPay. */
export function canUseOrangeMoneyManualCheckout(): boolean {
  return isOrangeMoneyCiEnabled() && !isOrangeMoneyApiConfigured();
}

function envFlag(name: string, defaultValue = true): boolean {
  const raw = process.env[name];
  if (raw == null || raw === "") return defaultValue;
  return raw === "1" || raw.toLowerCase() === "true";
}

export function orangeOrderIdBooking(bookingId: string): string {
  return `goride:booking:${bookingId}`;
}

export function orangeOrderIdGroup(bookingGroupId: string): string {
  return `goride:group:${bookingGroupId}`;
}

export function parseOrangeOrderId(orderId: string | null | undefined):
  | { kind: "booking"; bookingId: string }
  | { kind: "group"; bookingGroupId: string }
  | null {
  if (!orderId) return null;
  if (orderId.startsWith("goride:booking:")) {
    const bookingId = orderId.slice("goride:booking:".length);
    return bookingId ? { kind: "booking", bookingId } : null;
  }
  if (orderId.startsWith("goride:group:")) {
    const bookingGroupId = orderId.slice("goride:group:".length);
    return bookingGroupId ? { kind: "group", bookingGroupId } : null;
  }
  return null;
}

export function orangeWebpayCurrency(bookingCurrency: string): string {
  if (getOrangeWebpayEnv() === "dev") return "OUV";
  if (bookingCurrency === "XOF" || bookingCurrency === "XAF") return "XOF";
  throw new Error("Orange Money CI accepte uniquement les paiements en XOF.");
}

export function orangeWebpayApiPath(): string {
  const env = getOrangeWebpayEnv();
  return `/orange-money-webpay/${env}/v1`;
}
