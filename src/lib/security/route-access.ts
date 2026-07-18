/**
 * Liste blanche explicite des routes API publiques.
 * Toute autre route /api/* exige une session valide (défaut : refuser).
 */

import {
  isSearchImagePublic,
  isSupportChatPublic,
} from "@/lib/security/production-config";

const PUBLIC_API_EXACT = new Set<string>([
  "/api/search",
  "/api/fleet/damage-photos",
]);

const PUBLIC_API_PREFIXES = [
  "/api/health",
  "/api/analytics/marketplace",
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/me",
  "/api/auth/register",
  "/api/auth/phone",
  "/api/auth/password-reset",
  "/api/auth/oauth",
  "/api/auth/webauthn/login",
  "/api/auth/sso",
  "/api/auth/providers",
  "/api/privacy/policy",
  "/api/push/vapid-public-key",
  "/api/vehicles",
  "/api/fleet/vehicle-photos",
  "/api/fleet/map",
  "/api/public",
  "/api/agencies/pickup",
  "/api/places",
  "/api/search/facets",
  "/api/search/suggestions",
  "/api/bookings/calendar",
  "/api/calendar/vehicle",
  "/api/calendar/forecast",
  "/api/calendar/sync",
  "/api/calendar/stream",
  "/api/bookings/quote",
  "/api/pricing",
  "/api/bookings/availability",
  "/api/bookings/rules",
  "/api/contact",
  "/api/support",
  "/api/payment/methods",
  "/api/promotions/flash",
  "/api/checkin/unlock",
  "/api/stripe/webhook",
  "/api/webhooks/wave",
  "/api/webhooks/orange-money",
  "/api/platform/config",
  "/api/additional-services",
  "/api/vehicle-options",
  "/api/roadside-assistance",
  "/api/insurance",
] as const;

/** Chat support : public seulement si SUPPORT_CHAT_PUBLIC (défaut : non en prod). */
export function isSupportChatPublicRoute(pathname: string): boolean {
  return pathname === "/api/support/chat" || pathname.startsWith("/api/support/chat/");
}

/** Recherche image : public seulement si SEARCH_IMAGE_PUBLIC (défaut : non en prod). */
export function isSearchImagePublicRoute(pathname: string): boolean {
  return pathname === "/api/search/image";
}

export function isPublicApiRoute(pathname: string): boolean {
  if (PUBLIC_API_EXACT.has(pathname)) return true;

  if (isSupportChatPublicRoute(pathname) && isSupportChatPublic()) return true;
  if (isSearchImagePublicRoute(pathname) && isSearchImagePublic()) return true;

  return PUBLIC_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/** Webhook interne (secret dans x-webhook-secret), sans session cookie. */
export function isPaymentWebhookPatch(pathname: string, method: string): boolean {
  return pathname === "/api/bookings" && method.toUpperCase() === "PATCH";
}

const ADMIN_API_PREFIX = "/api/admin";
const HOST_API_PREFIX = "/api/host";
const CHAUFFEUR_API_PREFIX = "/api/chauffeur";

export function requiresAdminApi(pathname: string): boolean {
  return pathname === ADMIN_API_PREFIX || pathname.startsWith(`${ADMIN_API_PREFIX}/`);
}

export function requiresHostApi(pathname: string): boolean {
  return pathname === HOST_API_PREFIX || pathname.startsWith(`${HOST_API_PREFIX}/`);
}

export function requiresChauffeurApi(pathname: string): boolean {
  return pathname === CHAUFFEUR_API_PREFIX || pathname.startsWith(`${CHAUFFEUR_API_PREFIX}/`);
}

export function requiresAuthenticatedApi(pathname: string): boolean {
  if (!pathname.startsWith("/api")) return false;
  return !isPublicApiRoute(pathname);
}

export function isSuspiciousPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return (
    lower.includes("..") ||
    lower.includes("\\") ||
    lower.includes("%2e%2e") ||
    lower.includes("%5c")
  );
}
