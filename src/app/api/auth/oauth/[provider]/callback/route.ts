import { AuthProvider } from "@prisma/client";
import { jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";
import { findOrCreateOAuthUser } from "@/lib/auth/accounts";
import { isAccountActive } from "@/lib/auth/account-status";
import { establishSession } from "@/lib/auth/login";
import { safeMobileAppReturnUrl, safeMobileWebReturnUrl } from "@/lib/auth/oauth-mobile-return";
import { isOAuthProvider, exchangeOAuthCode } from "@/lib/auth/oauth";
import { sessionMetaFromRequest } from "@/lib/auth/request-meta";
import { prisma } from "@/lib/prisma";
import { oauthStateSecret } from "@/lib/security/oauth-state";
import { safeRedirectUrl } from "@/lib/security/safe-redirect";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import { oauthCallbackUriForGoogleMobileWeb, oauthCallbackUriForRequest } from "@/lib/site-url";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ provider: string }> };

function oauthErrorRedirect(request: NextRequest, code: string): NextResponse {
  return NextResponse.redirect(new URL(`/sign-in?error=${code}`, request.url));
}

function logOAuthCallbackError(stage: string, error: unknown, context?: Record<string, unknown>) {
  console.error("[oauth/callback]", { stage, ...context, error });
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { provider: raw } = await context.params;
    if (!isOAuthProvider(raw)) {
      return oauthErrorRedirect(request, "oauth");
    }

    const provider = raw as AuthProvider;
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    if (!code || !state) {
      return oauthErrorRedirect(request, "oauth");
    }

    let returnUrl = "/";
    let mobileReturnUrl: string | null = null;
    let mobileAppReturnUrl: string | null = null;
    try {
      const { payload } = await jwtVerify(state, oauthStateSecret());
      if (typeof payload.returnUrl === "string") {
        returnUrl = payload.returnUrl;
      }
      if (typeof payload.mobileReturnUrl === "string") {
        mobileReturnUrl = payload.mobileReturnUrl;
      }
      if (typeof payload.mobileAppReturnUrl === "string") {
        mobileAppReturnUrl = payload.mobileAppReturnUrl;
      }
    } catch {
      return oauthErrorRedirect(request, "oauth_state");
    }

    const redirectUri =
      mobileReturnUrl && provider === AuthProvider.google
        ? (oauthCallbackUriForGoogleMobileWeb() ??
          oauthCallbackUriForRequest(request.nextUrl.origin, provider))
        : oauthCallbackUriForRequest(request.nextUrl.origin, provider);

    const info = await exchangeOAuthCode(provider, code, redirectUri);
    if (!info) {
      return oauthErrorRedirect(request, "oauth_token");
    }

    let userId: string;
    try {
      const result = await findOrCreateOAuthUser(provider, info);
      userId = result.userId;
    } catch (error) {
      logOAuthCallbackError("user_account", error, { provider, email: info.email });
      return oauthErrorRedirect(request, "oauth_account");
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      logOAuthCallbackError("user_lookup", new Error("OAuth user not found after account lookup"), {
        provider,
        userId,
      });
      return oauthErrorRedirect(request, "user");
    }

    if (!isAccountActive(user)) {
      return oauthErrorRedirect(
        request,
        user.accountStatus === "blocked" ? "account_blocked" : "account_deleted",
      );
    }

    const safeMobileApp =
      mobileAppReturnUrl && provider === AuthProvider.google
        ? safeMobileAppReturnUrl(mobileAppReturnUrl)
        : null;
    if (safeMobileApp) {
      try {
        const { token } = await establishSession(user, sessionMetaFromRequest(request));
        const dest = new URL(safeMobileApp);
        dest.searchParams.set("sessionToken", token);
        // Schéma personnalisé (goride://) : redirection manuelle, NextResponse.redirect
        // n'accepte que http(s).
        return new NextResponse(null, {
          status: 302,
          headers: { Location: dest.toString() },
        });
      } catch (error) {
        logOAuthCallbackError("session", error, { provider, userId });
        return oauthErrorRedirect(request, "oauth_session");
      }
    }

    const safeMobileReturn = mobileReturnUrl ? safeMobileWebReturnUrl(mobileReturnUrl) : null;
    if (safeMobileReturn) {
      try {
        const { token } = await establishSession(user, sessionMetaFromRequest(request));
        const dest = new URL(safeMobileReturn);
        dest.searchParams.set("google_oauth", "success");
        dest.hash = `sessionToken=${encodeURIComponent(token)}`;
        const response = NextResponse.redirect(dest);
        response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
        return response;
      } catch (error) {
        logOAuthCallbackError("session", error, { provider, userId });
        return oauthErrorRedirect(request, "oauth_session");
      }
    }

    const response = NextResponse.redirect(safeRedirectUrl(returnUrl, request.url));
    try {
      await establishSession(user, sessionMetaFromRequest(request), response);
    } catch (error) {
      logOAuthCallbackError("session", error, { provider, userId });
      return oauthErrorRedirect(request, "oauth_session");
    }
    return response;
  } catch (error) {
    logOAuthCallbackError("unexpected", error);
    return oauthErrorRedirect(request, "oauth_server");
  }
}
