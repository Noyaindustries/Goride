import { AuthProvider } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import {
  isPrivateNetworkHostname,
  safeMobileAppReturnUrl,
  safeMobileWebReturnUrl,
} from "@/lib/auth/oauth-mobile-return";
import { isOAuthProvider, buildOAuthAuthorizeUrl } from "@/lib/auth/oauth";
import { SignJWT } from "jose";
import { oauthStateSecret } from "@/lib/security/oauth-state";
import { safeInternalPath } from "@/lib/security/safe-redirect";
import {
  isGoogleOAuthPublicCallbackConfigured,
  oauthCallbackUriForGoogleMobileWeb,
  oauthCallbackUriForRequest,
} from "@/lib/site-url";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ provider: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const { provider: raw } = await context.params;
  if (!isOAuthProvider(raw)) {
    return NextResponse.json({ error: "Fournisseur OAuth non supporté." }, { status: 400 });
  }

  const provider = raw as AuthProvider;
  const mobileWeb = request.nextUrl.searchParams.get("mobileWeb") === "1";
  const mobileApp = request.nextUrl.searchParams.get("mobileApp") === "1";
  const returnTo = request.nextUrl.searchParams.get("returnTo");

  let redirectUri = oauthCallbackUriForRequest(request.nextUrl.origin, provider);
  let statePayload: {
    returnUrl?: string;
    mobileReturnUrl?: string;
    mobileAppReturnUrl?: string;
  } = {
    returnUrl: safeInternalPath(request.nextUrl.searchParams.get("returnUrl"), "/"),
  };

  if (mobileApp && provider === AuthProvider.google) {
    const mobileAppReturnUrl = safeMobileAppReturnUrl(returnTo);
    if (!mobileAppReturnUrl) {
      return NextResponse.json(
        { error: "URL de retour de l'application invalide (attendu : goride://oauth/google)." },
        { status: 400 },
      );
    }
    // Google exige un callback HTTPS public (le schéma goride:// n'est pas accepté
    // pour un client « Application Web »). On réutilise le callback du site.
    redirectUri = oauthCallbackUriForRequest(request.nextUrl.origin, provider);
    statePayload = { mobileAppReturnUrl };
  } else if (mobileWeb && provider === AuthProvider.google) {
    const mobileReturnUrl = safeMobileWebReturnUrl(returnTo);
    if (!mobileReturnUrl) {
      return NextResponse.json(
        { error: "URL de retour mobile invalide (attendu : http://IP:8081/…)." },
        { status: 400 },
      );
    }

    const mobileCallback = oauthCallbackUriForGoogleMobileWeb();
    if (!mobileCallback) {
      return NextResponse.json(
        {
          error:
            "Callback OAuth non configuré. Définissez SITE_URL ou GOOGLE_OAUTH_PUBLIC_CALLBACK_BASE (ngrok).",
        },
        { status: 503 },
      );
    }

    if (
      !isGoogleOAuthPublicCallbackConfigured() &&
      isPrivateNetworkHostname(new URL(mobileReturnUrl).hostname)
    ) {
      return NextResponse.json(
        {
          error:
            "Google n'accepte pas les IP privées (192.168.x.x). Utilisez http://localhost:8081 sur un PC, ou configurez GOOGLE_OAUTH_PUBLIC_CALLBACK_BASE (tunnel ngrok).",
        },
        { status: 400 },
      );
    }

    redirectUri = mobileCallback;
    statePayload = { mobileReturnUrl };
  }

  const state = await new SignJWT(statePayload)
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("10m")
    .sign(oauthStateSecret());

  const url = buildOAuthAuthorizeUrl(provider, state, redirectUri);
  if (!url) {
    return NextResponse.json(
      {
        error: `OAuth ${provider} non configuré. Définissez ${provider.toUpperCase()}_CLIENT_ID et _CLIENT_SECRET.`,
      },
      { status: 503 },
    );
  }

  return NextResponse.redirect(url);
}
