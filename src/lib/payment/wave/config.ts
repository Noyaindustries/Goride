export const WAVE_API_BASE = "https://api.wave.com";

export function isWaveApiConfigured(): boolean {
  return Boolean(process.env.WAVE_API_KEY?.trim());
}

export function getWaveApiKey(): string | null {
  const key = process.env.WAVE_API_KEY?.trim();
  return key || null;
}

export function getWaveWebhookSecret(): string | null {
  const secret = process.env.WAVE_WEBHOOK_SECRET?.trim();
  return secret || null;
}

export function getWaveSigningSecret(): string | null {
  const secret = process.env.WAVE_SIGNING_SECRET?.trim();
  return secret || null;
}

export function isWaveManualConfigured(): boolean {
  return Boolean(process.env.PAYMENT_WAVE_CI_MERCHANT_PHONE?.trim());
}

/** Affichage dans le sélecteur de paiement (indépendant des clés API). */
export function isWaveCiEnabled(): boolean {
  return envFlag("PAYMENT_WAVE_CI_ENABLED", true);
}

/** Flux manuel (transfert + référence) sans API Wave. */
export function canUseWaveManualCheckout(): boolean {
  return isWaveCiEnabled() && !isWaveApiConfigured();
}

function envFlag(name: string, defaultValue = true): boolean {
  const raw = process.env[name];
  if (raw == null || raw === "") return defaultValue;
  return raw === "1" || raw.toLowerCase() === "true";
}

export function waveClientReferenceBooking(bookingId: string): string {
  return `goride:booking:${bookingId}`;
}

export function waveClientReferenceGroup(bookingGroupId: string): string {
  return `goride:group:${bookingGroupId}`;
}

export function parseWaveClientReference(ref: string | null | undefined):
  | { kind: "booking"; bookingId: string }
  | { kind: "group"; bookingGroupId: string }
  | null {
  if (!ref) return null;
  if (ref.startsWith("goride:booking:")) {
    const bookingId = ref.slice("goride:booking:".length);
    return bookingId ? { kind: "booking", bookingId } : null;
  }
  if (ref.startsWith("goride:group:")) {
    const bookingGroupId = ref.slice("goride:group:".length);
    return bookingGroupId ? { kind: "group", bookingGroupId } : null;
  }
  return null;
}
