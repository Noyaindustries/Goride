import { NextRequest, NextResponse } from "next/server";
import { requestPasswordReset } from "@/lib/auth/password-reset";
import { securityContextFromRequest } from "@/lib/security/request-context";
import { checkRateLimitDistributed, rateLimitKey, RATE_LIMITS } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const sec = securityContextFromRequest(request);
    const rl = await checkRateLimitDistributed(
      rateLimitKey("auth-pwd-reset", sec.ipAddress),
      RATE_LIMITS.authPasswordReset,
    );
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop de demandes. Réessayez plus tard." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
      );
    }

    const body = (await request.json()) as { email?: string };
    const result = await requestPasswordReset(body.email ?? "");

    if (result.message === "Adresse e-mail invalide.") {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    return NextResponse.json({
      message: result.message,
      ...(result.devResetUrl ? { devResetUrl: result.devResetUrl } : {}),
    });
  } catch (error) {
    console.error("[password-reset/request]", error);
    return NextResponse.json(
      { error: "Impossible d’envoyer l’e-mail pour le moment. Réessayez plus tard." },
      { status: 500 },
    );
  }
}
