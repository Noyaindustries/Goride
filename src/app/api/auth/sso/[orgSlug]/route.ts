import { NextRequest, NextResponse } from "next/server";
import { findOrganizationBySlug, resolveEnterpriseSsoRedirect } from "@/lib/auth/sso";
import { establishSession } from "@/lib/auth/login";
import { sessionMetaFromRequest } from "@/lib/auth/request-meta";
import { prisma } from "@/lib/prisma";
import { isAllowedIdpRedirectUrl } from "@/lib/security/idp-url";
import { isSsoDemoAllowed, isSsoDemoEmailAllowed } from "@/lib/security/production-config";
import { safeInternalPath, safeRedirectUrl } from "@/lib/security/safe-redirect";
import { oauthRedirectBase } from "@/lib/site-url";
import { writeAuditLog } from "@/lib/security/audit";
import { securityContextFromRequest } from "@/lib/security/request-context";

type RouteContext = { params: Promise<{ orgSlug: string }> };

/**
 * SSO entreprise : redirige vers l'IdP si configuré.
 * Mode démo (email) : uniquement hors production ou SSO_DEMO_ENABLED=true.
 */
export async function GET(request: NextRequest, context: RouteContext) {
  const { orgSlug } = await context.params;
  const org = await findOrganizationBySlug(orgSlug);
  if (!org || !org.ssoEnabled) {
    return NextResponse.json({ error: "Organisation SSO introuvable." }, { status: 404 });
  }

  const idpUrl = resolveEnterpriseSsoRedirect(org);
  if (idpUrl && !request.nextUrl.searchParams.has("demo")) {
    if (!isAllowedIdpRedirectUrl(idpUrl)) {
      return NextResponse.json({ error: "Configuration SSO invalide." }, { status: 503 });
    }
    return NextResponse.redirect(idpUrl);
  }

  if (!isSsoDemoAllowed()) {
    const sec = securityContextFromRequest(request);
    await writeAuditLog({
      action: "admin_action",
      ipAddress: sec.ipAddress,
      userAgent: sec.userAgent,
      success: false,
      metadata: { kind: "sso_demo_blocked", orgSlug },
    });
    return NextResponse.json(
      { error: "Mode démonstration SSO désactivé." },
      { status: 403 },
    );
  }

  const demoEmail = request.nextUrl.searchParams.get("email");
  if (!demoEmail) {
    const base = oauthRedirectBase(request.nextUrl.origin);
    return NextResponse.redirect(
      `${base}/sign-in?sso=${orgSlug}&hint=${encodeURIComponent(`Connexion SSO — ${org.name}`)}`,
    );
  }

  const email = demoEmail.trim().toLowerCase().slice(0, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Email invalide." }, { status: 400 });
  }

  if (!isSsoDemoEmailAllowed(email)) {
    return NextResponse.json({ error: "Compte non autorisé en mode démo." }, { status: 403 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json(
      { error: "Compte inexistant. Contactez l'administrateur de votre organisation." },
      { status: 404 },
    );
  }

  await prisma.organizationMember.upsert({
    where: {
      organizationId_userId: { organizationId: org.id, userId: user.id },
    },
    create: { organizationId: org.id, userId: user.id, role: "member" },
    update: {},
  });

  const returnPath = safeInternalPath(
    request.nextUrl.searchParams.get("returnUrl"),
    "/compte",
  );
  const response = NextResponse.redirect(safeRedirectUrl(returnPath, request.url, "/compte"));
  await establishSession(user, sessionMetaFromRequest(request), response);
  return response;
}

export async function POST(request: NextRequest, context: RouteContext) {
  return GET(request, context);
}
