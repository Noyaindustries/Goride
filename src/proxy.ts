import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { readSessionTokenFromRequest } from "@/lib/auth/session-request";
import { verifySessionTokenFull } from "@/lib/session";
import { applySecurityHeaders } from "@/lib/security/headers";
import { isAllowedMutationOrigin } from "@/lib/security/origin";
import { rateLimitForProxyRequest } from "@/lib/security/proxy-rate-limits";
import { validateProductionSecurityEnv } from "@/lib/security/production-config";
import { userCanAccessHostApi } from "@/lib/security/host-access";
import { safeInternalPath } from "@/lib/security/safe-redirect";
import {
  isPaymentWebhookPatch,
  isPublicApiRoute,
  isSuspiciousPath,
  requiresAdminApi,
  requiresAuthenticatedApi,
  requiresChauffeurApi,
  requiresHostApi,
} from "@/lib/security/route-access";
import { securityContextFromRequest } from "@/lib/security/request-context";
import {
  hasValidClientMutationHeader,
  requiresClientMutationHeader,
} from "@/lib/security/mutation-guard";
import { applyCorsHeaders } from "@/lib/security/cors";

const protectedPagePrefixes = ["/reservations", "/admin", "/compte", "/hote", "/chauffeur"];

function deny(status: number, message: string, retryAfterSec?: number): NextResponse {
  const res = NextResponse.json({ error: message }, { status });
  if (retryAfterSec) {
    res.headers.set("Retry-After", String(retryAfterSec));
  }
  return applySecurityHeaders(res);
}

type SessionWithRole = {
  userId: string;
  token: string;
  role: UserRole;
};

/** JWT + une requête DB (session + rôle). */
async function resolveSessionWithRole(
  request: NextRequest,
): Promise<SessionWithRole | null> {
  const token = readSessionTokenFromRequest(request);
  if (!token) return null;
  const verified = await verifySessionTokenFull(token);
  if (!verified?.userId) return null;

  const { resolveProxySession } = await import("@/lib/auth/session-manager");
  return resolveProxySession(verified.userId, verified.token);
}

export default async function proxy(request: NextRequest) {
  const securityGate = validateProductionSecurityEnv();
  if (!securityGate.ok) {
    const res = NextResponse.json(
      {
        error: "Service temporairement indisponible.",
        code: "CONFIG_INVALID",
        issues: securityGate.issues,
        hint: "Configurez les variables d'environnement sur Vercel (voir docs/VERCEL.md).",
      },
      { status: 503 },
    );
    return applySecurityHeaders(res);
  }

  const { pathname } = request.nextUrl;

  const withApiCors = (res: NextResponse): NextResponse => {
    if (!pathname.startsWith("/api")) return res;
    return applyCorsHeaders(res, request);
  };

  if (isSuspiciousPath(pathname)) {
    return withApiCors(applySecurityHeaders(new NextResponse(null, { status: 404 })));
  }

  if (pathname.startsWith("/api/seed")) {
    return withApiCors(applySecurityHeaders(new NextResponse(null, { status: 404 })));
  }

  // Preflight CORS: évite que les réponses OPTIONS n'arrivent sans en-têtes.
  if (pathname.startsWith("/api") && request.method.toUpperCase() === "OPTIONS") {
    return withApiCors(applySecurityHeaders(new NextResponse(null, { status: 204 })));
  }

  const sec = securityContextFromRequest(request);
  const limited = await rateLimitForProxyRequest(request, sec.ipAddress);
  if (limited) {
    return deny(429, "Trop de requêtes. Réessayez plus tard.", limited.retryAfterSec);
  }

  if (pathname.startsWith("/api") && !isAllowedMutationOrigin(request, pathname)) {
    return withApiCors(deny(403, "Origine non autorisée."));
  }

  if (
    pathname.startsWith("/api") &&
    requiresClientMutationHeader(pathname, request.method) &&
    !hasValidClientMutationHeader(request)
  ) {
    return withApiCors(deny(403, "Requête non autorisée."));
  }

  if (pathname.startsWith("/api")) {
    if (isPaymentWebhookPatch(pathname, request.method)) {
      return withApiCors(applySecurityHeaders(NextResponse.next()));
    }

    if (requiresAuthenticatedApi(pathname)) {
      const session = await resolveSessionWithRole(request);
      if (!session?.userId || !session.role) {
        return withApiCors(deny(401, "Authentification requise."));
      }

      if (requiresAdminApi(pathname)) {
        if (session.role !== UserRole.admin) {
          return withApiCors(deny(403, "Accès administrateur requis."));
        }
      }

      if (requiresChauffeurApi(pathname)) {
        if (session.role !== UserRole.chauffeur && session.role !== UserRole.admin) {
          return withApiCors(deny(403, "Accès chauffeur requis."));
        }
      }

      if (requiresHostApi(pathname)) {
        const allowed = await userCanAccessHostApi(
          session.userId,
          session.role,
          pathname,
          request.method,
        );
        if (!allowed) {
          return withApiCors(deny(403, "Accès hôte requis."));
        }
      }
    }

    return withApiCors(applySecurityHeaders(NextResponse.next()));
  }

  const needsPageSession =
    pathname.startsWith("/admin") ||
    protectedPagePrefixes.some((prefix) => pathname.startsWith(prefix));

  const session = needsPageSession ? await resolveSessionWithRole(request) : null;
  const userId = session?.userId ?? null;

  if (pathname.startsWith("/admin") && userId && session?.role !== UserRole.admin) {
    return applySecurityHeaders(NextResponse.redirect(new URL("/compte", request.url)));
  }

  if (protectedPagePrefixes.some((prefix) => pathname.startsWith(prefix)) && !userId) {
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("redirect", safeInternalPath(pathname, "/compte"));
    return applySecurityHeaders(NextResponse.redirect(signIn));
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
