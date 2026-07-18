/** Pays par défaut pour les numéros sans indicatif (GoRide Côte d'Ivoire). */
const DEFAULT_COUNTRY_CODE = process.env.SMS_DEFAULT_COUNTRY_CODE ?? "225";

export function toE164(phone: string): string {
  let digits = phone.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+")) return `+${digits.slice(1).replace(/\D/g, "")}`;
  if (digits.startsWith("00")) digits = digits.slice(2);
  digits = digits.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    digits = `${DEFAULT_COUNTRY_CODE}${digits.slice(1)}`;
  } else if (!digits.startsWith(DEFAULT_COUNTRY_CODE)) {
    digits = `${DEFAULT_COUNTRY_CODE}${digits}`;
  }
  return `+${digits}`;
}

/** Normalise et valide un numéro saisi à l'inscription (format E.164, CI par défaut). */
export function normalizeSignupPhone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Numéro de téléphone requis.");
  }
  const e164 = toE164(trimmed);
  const digits = e164.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    throw new Error("Numéro de téléphone invalide.");
  }
  return e164;
}
