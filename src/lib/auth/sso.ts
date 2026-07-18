import { prisma } from "@/lib/prisma";
import { safeInternalPath } from "@/lib/security/safe-redirect";

export async function findOrganizationBySlug(slug: string) {
  return prisma.organization.findUnique({
    where: { slug },
    include: { members: { take: 1 } },
  });
}

export async function findOrganizationByEmailDomain(email: string) {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain) return null;
  return prisma.organization.findFirst({
    where: { domain, ssoEnabled: true },
  });
}

export function buildSsoLoginUrl(orgSlug: string, returnUrl: string): string {
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  const params = new URLSearchParams({ returnUrl: safeInternalPath(returnUrl, "/compte") });
  return `${base}/api/auth/sso/${orgSlug}?${params.toString()}`;
}

/** Point d'extension SAML/OIDC — renvoie l'URL IdP quand metadata est configurée */
export function resolveEnterpriseSsoRedirect(org: {
  slug: string;
  ssoMetadataUrl: string | null;
  ssoProvider: string | null;
}): string | null {
  if (!org.ssoMetadataUrl) return null;
  return org.ssoMetadataUrl;
}
