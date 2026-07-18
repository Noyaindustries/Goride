/** Retire guillemets accidentels dans .env (`SITE_URL="http://…"`). */
export function normalizeEnvUrl(value: string | undefined | null): string | null {
  if (!value?.trim()) return null;
  let s = value.trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    s = s.slice(1, -1).trim();
  }
  return s.replace(/\/$/, "") || null;
}

function normalizeHost(host: string): string {
  return host.replace(/^www\./i, "").toLowerCase();
}

/** Même site (tolère www. et ports identiques). */
export function oauthHostsMatch(urlA: string, urlB: string): boolean {
  try {
    const a = new URL(urlA);
    const b = new URL(urlB);
    return a.protocol === b.protocol && normalizeHost(a.host) === normalizeHost(b.host);
  } catch {
    return false;
  }
}

/**
 * Base URL pour OAuth / SSO.
 * - Production : `SITE_URL` si aligné avec la requête, sinon origine HTTPS de la requête.
 * - Dev : origine de la requête si le host diffère (ex. 127.0.0.1 vs localhost).
 */
export function oauthRedirectBase(requestOrigin: string): string {
  const configured = normalizeEnvUrl(process.env.SITE_URL);
  const origin = requestOrigin.replace(/\/$/, "");

  if (!configured) return origin;

  if (process.env.NODE_ENV === "production") {
    if (oauthHostsMatch(configured, origin)) return origin;
    if (origin.startsWith("https://") && !/localhost|127\.0\.0\.1/i.test(origin)) {
      console.warn("[oauth] SITE_URL ne correspond pas à la requête — utilisation de l’origine", {
        siteUrl: configured,
        requestOrigin: origin,
      });
      return origin;
    }
    return configured;
  }

  try {
    if (!oauthHostsMatch(configured, origin)) return origin;
  } catch {
    return configured;
  }

  return configured;
}

/** URI de callback OAuth pour une requête entrante (authorize + token exchange). */
export function oauthCallbackUriForRequest(requestOrigin: string, provider: string): string {
  return `${oauthRedirectBase(requestOrigin)}/api/auth/oauth/${provider}/callback`;
}

/**
 * Callback Google pour Expo web sur réseau local : Google n'accepte pas les IP privées.
 * Utilisez GOOGLE_OAUTH_PUBLIC_CALLBACK_BASE (ex. URL ngrok) ou SITE_URL (localhost sur PC).
 */
export function oauthCallbackUriForGoogleMobileWeb(): string | null {
  const publicBase = normalizeEnvUrl(process.env.GOOGLE_OAUTH_PUBLIC_CALLBACK_BASE);
  if (publicBase) {
    return `${publicBase}/api/auth/oauth/google/callback`;
  }
  const site = normalizeEnvUrl(process.env.SITE_URL);
  if (site) {
    return `${site}/api/auth/oauth/google/callback`;
  }
  return null;
}

export function isGoogleOAuthPublicCallbackConfigured(): boolean {
  return Boolean(normalizeEnvUrl(process.env.GOOGLE_OAUTH_PUBLIC_CALLBACK_BASE));
}

/** URI de redirection OAuth Google (ou autre fournisseur). */
export function oauthCallbackUrl(provider: string, requestOrigin?: string): string {
  const base = requestOrigin
    ? oauthRedirectBase(requestOrigin)
    : normalizeEnvUrl(process.env.SITE_URL) ?? "http://localhost:3000";
  return `${base}/api/auth/oauth/${provider}/callback`;
}

/** URL publique configurée (SITE_URL ou https://VERCEL_URL sur Vercel). */
export function resolveConfiguredSiteUrl(): string | null {
  const site = normalizeEnvUrl(process.env.SITE_URL);
  if (site) return site;

  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) {
    const host = vercel.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return `https://${host}`;
  }

  return null;
}

/** URL publique du site (sans slash final). */
export function getSiteUrl(): string {
  return resolveConfiguredSiteUrl() ?? "http://localhost:3000";
}
