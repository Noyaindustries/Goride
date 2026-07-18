/** Chemins internes autorisés après OAuth / SSO / login. */
const ALLOWED_PATH_PREFIXES = [
  "/",
  "/compte",
  "/reservations",
  "/recherche",
  "/vehicules",
  "/reserver",
  "/support",
  "/hote",
  "/chauffeur",
  "/admin",
  "/sign-in",
  "/sign-up",
  "/mot-de-passe-oublie",
  "/reinitialiser-mot-de-passe",
  "/checkin",
  "/nos-services",
  "/a-propos",
  "/carte",
  "/services",
] as const;

const DEFAULT_RETURN = "/";

function pathOnly(value: string): string {
  const noHash = value.split("#")[0] ?? value;
  return noHash.split("?")[0] ?? noHash;
}

/**
 * Valide une URL de retour relative (anti open-redirect).
 * Rejette `//evil.com`, `https://…`, `..`, etc.
 */
export function safeInternalPath(
  candidate: string | null | undefined,
  fallback: string = DEFAULT_RETURN,
): string {
  if (!candidate?.trim()) return fallback;

  const raw = candidate.trim();
  if (
    raw.includes("://") ||
    raw.startsWith("//") ||
    raw.startsWith("\\") ||
    !raw.startsWith("/") ||
    raw.includes("@")
  ) {
    return fallback;
  }

  const pathname = pathOnly(raw);
  if (pathname.includes("..") || /[\0\r\n]/.test(pathname)) {
    return fallback;
  }

  const allowed = ALLOWED_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || (prefix !== "/" && pathname.startsWith(`${prefix}/`)),
  );

  return allowed ? raw : fallback;
}

export function safeRedirectUrl(
  candidate: string | null | undefined,
  requestUrl: string,
  fallback: string = DEFAULT_RETURN,
): URL {
  return new URL(safeInternalPath(candidate, fallback), requestUrl);
}
