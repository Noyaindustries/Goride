import { isCorsAllowedOrigin } from "@/lib/security/cors";

export type WebAuthnClientContext = {
  rpID: string;
  expectedOrigin: string;
};

/** Contexte WebAuthn pour l'app mobile / Expo web (origine distincte du site). */
export function resolveWebAuthnClientContext(
  originHeader: string | null,
): WebAuthnClientContext | null {
  if (!originHeader) return null;
  if (!isCorsAllowedOrigin(originHeader)) return null;

  try {
    const url = new URL(originHeader);
    return {
      rpID: url.hostname,
      expectedOrigin: url.origin,
    };
  } catch {
    return null;
  }
}
