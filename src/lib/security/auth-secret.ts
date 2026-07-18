const DEV_FALLBACK = "goride-dev-only-not-for-production";

export function authSecretBytes(): Uint8Array {
  const secret = process.env.AUTH_SECRET?.trim();
  const isProd = process.env.NODE_ENV === "production";
  const minLen = isProd ? 32 : 16;

  if (!secret || secret.length < minLen) {
    if (isProd) {
      throw new Error(`AUTH_SECRET manquant ou trop court (min. ${minLen} caractères)`);
    }
    return new TextEncoder().encode(DEV_FALLBACK);
  }

  if (
    isProd &&
    (secret === DEV_FALLBACK || secret === "goride-oauth-state" || /^(change-?me|secret|test|password)$/i.test(secret))
  ) {
    throw new Error("AUTH_SECRET trop faible pour la production");
  }

  return new TextEncoder().encode(secret);
}
