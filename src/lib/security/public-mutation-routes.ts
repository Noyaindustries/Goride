/** Routes publiques autorisées en POST/PUT/PATCH sans en-tête X-GoRide-Client. */
const PUBLIC_MUTATION_PREFIXES = [
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/register",
  "/api/auth/phone",
  "/api/auth/password-reset",
  "/api/auth/webauthn/login",
  "/api/auth/webauthn/register",
  "/api/auth/oauth",
  "/api/auth/sso",
  "/api/contact",
  "/api/checkin/unlock",
] as const;

export function isExemptClientMutationHeader(pathname: string): boolean {
  return PUBLIC_MUTATION_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}
