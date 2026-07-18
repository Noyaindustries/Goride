import { NextRequest, NextResponse } from "next/server";
import { establishSession, jsonWithSession } from "@/lib/auth/login";
import { createPending2FaToken } from "@/lib/auth/pending-2fa";
import { sessionMetaFromRequest } from "@/lib/auth/request-meta";
import { writeAuditLog } from "@/lib/security/audit";
import { accountAuthErrorMessage, isAccountActive } from "@/lib/auth/account-status";
import { assessFraudRisk } from "@/lib/security/fraud";
import { securityContextFromRequest } from "@/lib/security/request-context";
import { checkRateLimitDistributed, rateLimitKey, RATE_LIMITS } from "@/lib/security/rate-limit";
import { verifyTwoFactorLogin } from "@/lib/auth/two-factor";
import { verifyPassword } from "@/lib/password";
import { authRouteErrorResponse } from "@/lib/auth/route-errors";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      twoFactorCode?: string;
      pendingToken?: string;
    };

    if (body.pendingToken && body.twoFactorCode) {
      const sec2fa = securityContextFromRequest(request);
      const rl2fa = await checkRateLimitDistributed(
        rateLimitKey("auth-2fa", sec2fa.ipAddress),
        RATE_LIMITS.auth2fa,
      );
      if (!rl2fa.allowed) {
        return NextResponse.json(
          { error: "Trop de tentatives 2FA. Réessayez plus tard." },
          { status: 429, headers: { "Retry-After": String(rl2fa.retryAfterSec) } },
        );
      }

      const { verifyPending2FaToken } = await import("@/lib/auth/pending-2fa");
      const userId = await verifyPending2FaToken(body.pendingToken);
      if (!userId) {
        return NextResponse.json({ error: "Session 2FA expirée. Reconnectez-vous." }, { status: 401 });
      }
      const valid = await verifyTwoFactorLogin(userId, body.twoFactorCode);
      if (!valid) {
        return NextResponse.json({ error: "Code 2FA invalide." }, { status: 401 });
      }
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
      }
      if (!isAccountActive(user)) {
        return NextResponse.json(
          { error: accountAuthErrorMessage(user.accountStatus) },
          { status: 403 },
        );
      }
      return jsonWithSession(user, sessionMetaFromRequest(request), undefined, request);
    }

    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json({ error: "Email et mot de passe requis." }, { status: 400 });
    }

    const sec = securityContextFromRequest(request);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
      await writeAuditLog({
        actorEmail: email,
        action: "login_failed",
        ipAddress: sec.ipAddress,
        userAgent: sec.userAgent,
        success: false,
      });
      return NextResponse.json({ error: "Identifiants incorrects." }, { status: 401 });
    }

    if (!isAccountActive(user)) {
      await writeAuditLog({
        userId: user.id,
        actorEmail: email,
        action: "login_failed",
        ipAddress: sec.ipAddress,
        userAgent: sec.userAgent,
        success: false,
        metadata: { reason: "account_inactive", accountStatus: user.accountStatus },
      });
      return NextResponse.json(
        { error: accountAuthErrorMessage(user.accountStatus) },
        { status: 403 },
      );
    }

    const fraud = await assessFraudRisk({
      userId: user.id,
      email,
      ipAddress: sec.ipAddress,
      userAgent: sec.userAgent,
      action: "login",
    });
    if (fraud.blocked) {
      return NextResponse.json(
        { error: "Connexion bloquée pour suspicion de fraude. Contactez le support." },
        { status: 403 },
      );
    }

    if (user.twoFactorEnabled) {
      const pendingToken = await createPending2FaToken(user.id);
      return NextResponse.json({
        requiresTwoFactor: true,
        pendingToken,
        message: "Saisissez le code de votre application d'authentification.",
      });
    }

    await writeAuditLog({
      userId: user.id,
      actorEmail: email,
      action: "login_success",
      ipAddress: sec.ipAddress,
      userAgent: sec.userAgent,
      metadata: { fraudScore: fraud.riskScore },
    });
    return jsonWithSession(user, sessionMetaFromRequest(request), undefined, request);
  } catch (error) {
    return authRouteErrorResponse(error, "auth/login", "Connexion impossible.");
  }
}

export async function PUT(request: NextRequest) {
  return POST(request);
}
