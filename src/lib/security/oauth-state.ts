import { authSecretBytes } from "@/lib/security/auth-secret";

/** Secret pour JWT OAuth state — jamais de fallback faible en production. */
export function oauthStateSecret(): Uint8Array {
  return authSecretBytes();
}
