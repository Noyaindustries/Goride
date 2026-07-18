import { AuthProvider } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { findOrCreateOAuthUser } from "@/lib/auth/accounts";
import { isAccountActive, accountAuthErrorMessage } from "@/lib/auth/account-status";
import { jsonWithSession } from "@/lib/auth/login";
import { exchangeOAuthCode, isOAuthProvider } from "@/lib/auth/oauth";
import { sessionMetaFromRequest } from "@/lib/auth/request-meta";
import { prisma } from "@/lib/prisma";
import { securityContextFromRequest } from "@/lib/security/request-context";
import { checkRateLimitDistributed, rateLimitKey, RATE_LIMITS } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

type MobileOAuthBody = {
  provider?: string;
  code?: string;
  redirectUri?: string;
};

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as MobileOAuthBody;
    const providerRaw = body.provider?.trim().toLowerCase();
    const code = body.code?.trim();
    const redirectUri = body.redirectUri?.trim();

    if (!providerRaw || !isOAuthProvider(providerRaw)) {
      return NextResponse.json({ error: "Fournisseur OAuth non supporté." }, { status: 400 });
    }

    if (providerRaw !== AuthProvider.google) {
      return NextResponse.json(
        { error: "Seule la connexion Google est disponible sur l'application mobile." },
        { status: 400 },
      );
    }

    if (!code || !redirectUri) {
      return NextResponse.json({ error: "Code OAuth ou redirection manquant." }, { status: 400 });
    }

    if (!/^https?:\/\//i.test(redirectUri) && !redirectUri.startsWith("goride://")) {
      return NextResponse.json({ error: "URI de redirection OAuth invalide." }, { status: 400 });
    }

    const sec = securityContextFromRequest(request);
    const rl = await checkRateLimitDistributed(rateLimitKey("auth-login", sec.ipAddress), RATE_LIMITS.authLogin);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop de tentatives. Réessayez plus tard." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
      );
    }

    const provider = providerRaw as AuthProvider;
    const info = await exchangeOAuthCode(provider, code, redirectUri);
    if (!info) {
      return NextResponse.json(
        {
          error:
            "Échange Google impossible. Vérifiez l'URI de redirection dans Google Cloud Console (Expo / goride://).",
        },
        { status: 401 },
      );
    }

    const { userId } = await findOrCreateOAuthUser(provider, info);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: "Compte introuvable après connexion Google." }, { status: 404 });
    }

    if (!isAccountActive(user)) {
      return NextResponse.json(
        { error: accountAuthErrorMessage(user.accountStatus) },
        { status: 403 },
      );
    }

    return jsonWithSession(user, sessionMetaFromRequest(request), undefined, request);
  } catch (error) {
    console.error("[oauth/mobile]", error);
    return NextResponse.json(
      { error: "Connexion Google impossible. Réessayez dans un instant." },
      { status: 500 },
    );
  }
}
