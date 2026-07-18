import { NextRequest, NextResponse } from "next/server";
import { confirmPasswordReset } from "@/lib/auth/password-reset";
import { securityContextFromRequest } from "@/lib/security/request-context";
import { checkRateLimitDistributed, rateLimitKey, RATE_LIMITS } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const sec = securityContextFromRequest(request);
    const rl = await checkRateLimitDistributed(
      rateLimitKey("auth-pwd-confirm", sec.ipAddress),
      RATE_LIMITS.authPasswordReset,
    );
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop de tentatives. Réessayez plus tard." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
      );
    }

    const body = (await request.json()) as { token?: string; password?: string };
    const result = await confirmPasswordReset(body.token ?? "", body.password ?? "");

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ message: result.message });
  } catch (error) {
    console.error("[password-reset/confirm]", error);
    return NextResponse.json({ error: "Réinitialisation impossible." }, { status: 500 });
  }
}
