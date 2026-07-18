import type { NextRequest } from "next/server";
import { getSiteUrl, normalizeEnvUrl } from "@/lib/site-url";
import { isProduction } from "@/lib/security/production-config";

function requestOrigin(request: NextRequest): string | null {
  try {
    return new URL(request.url).origin;
  } catch {
    return null;
  }
}

function allowedOrigins(): string[] {
  const site = getSiteUrl().replace(/\/$/, "");
  const extras = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((o) => normalizeEnvUrl(o) ?? o.trim().replace(/\/$/, ""))
    .filter(Boolean);

  const set = new Set<string>();
  if (site) {
    set.add(site);
    try {
      const url = new URL(site);
      if (url.hostname === "localhost") {
        set.add(`http://127.0.0.1:${url.port || "3000"}`);
      }
    } catch {
      /* ignore */
    }
  }

  const vercelHost = process.env.VERCEL_URL?.trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (vercelHost) {
    set.add(`https://${vercelHost}`);
  }

  for (const o of extras) set.add(o);
  return [...set];
}

function refererMatchesAllowed(referer: string, allowed: string[]): boolean {
  try {
    const ref = new URL(referer);
    const origin = `${ref.protocol}//${ref.host}`;
    return allowed.some((a) => origin === a || referer.startsWith(`${a}/`));
  } catch {
    return false;
  }
}

const WEBHOOK_PREFIXES = ["/api/stripe/webhook", "/api/webhooks/wave", "/api/webhooks/orange-money"];

export function isWebhookRoute(pathname: string): boolean {
  return WEBHOOK_PREFIXES.some((p) => pathname.startsWith(p));
}

/** PATCH /api/bookings avec x-webhook-secret (appel serveur-à-serveur). */
export function isPaymentWebhookMutation(request: NextRequest, pathname: string): boolean {
  return (
    pathname === "/api/bookings" &&
    request.method.toUpperCase() === "PATCH" &&
    !!request.headers.get("x-webhook-secret")?.trim()
  );
}

/** Bloque les requêtes mutantes cross-site (CSRF) sauf webhooks signés. */
export function isAllowedMutationOrigin(request: NextRequest, pathname: string): boolean {
  if (isWebhookRoute(pathname) || isPaymentWebhookMutation(request, pathname)) return true;

  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const origin = request.headers.get("origin");
  const reqOrigin = requestOrigin(request);

  // En dev / non-prod, tolérer les origines locales quel que soit le port.
  // Permet Expo Web / Vite / Next en multi-ports (ex: localhost:8081 -> localhost:3000).
  if (!isProduction() && origin) {
    try {
      const u = new URL(origin);
      if (u.hostname === "localhost" || u.hostname === "127.0.0.1") return true;
      if (/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(`${u.hostname}.`)) return true;
    } catch {
      // ignore
    }
  }

  /** Même hôte que la requête (preview Vercel, domaine custom, etc.). */
  if (origin && reqOrigin && origin === reqOrigin) {
    return true;
  }

  const allowed = allowedOrigins();
  if (origin) {
    return allowed.some((a) => origin === a || origin.startsWith(`${a}/`));
  }

  if (reqOrigin && allowed.some((a) => reqOrigin === a || reqOrigin.startsWith(`${a}/`))) {
    return true;
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "same-origin" || fetchSite === "same-site") {
    return true;
  }

  // Client non navigateur (app mobile native React Native, appel serveur-à-serveur) :
  // les navigateurs envoient toujours `Origin` sur une mutation cross-origin et un
  // `Sec-Fetch-Site` sur les versions modernes. L'absence des deux exclut une CSRF
  // pilotée par navigateur → on autorise (sinon les mutations mobiles tombent en 403
  // si SITE_URL/ALLOWED_ORIGINS ne matche pas exactement l'hôte appelé, ex. www vs apex).
  if (!origin && !fetchSite) {
    return true;
  }

  if (isProduction()) {
    return false;
  }

  const referer = request.headers.get("referer");
  return Boolean(referer && refererMatchesAllowed(referer, allowed));
}
