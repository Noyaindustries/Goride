/** Routes marketing avec `LandingNav` (pas le Header app global). */
export const MARKETING_SITE_NAV_PREFIXES = [
  "/nos-services",
  "/a-propos",
  "/legal",
  "/support",
] as const;

export function usesMarketingSiteNav(pathname: string): boolean {
  return MARKETING_SITE_NAV_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
