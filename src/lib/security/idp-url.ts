const BLOCKED_PROTOCOLS = new Set(["javascript:", "data:", "file:", "vbscript:"]);

/** Valide une URL de redirection IdP SAML/OIDC (HTTPS uniquement en prod). */
export function isAllowedIdpRedirectUrl(raw: string): boolean {
  try {
    const url = new URL(raw.trim());
    if (BLOCKED_PROTOCOLS.has(url.protocol.toLowerCase())) return false;

    if (process.env.NODE_ENV === "production") {
      return url.protocol === "https:";
    }

    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
