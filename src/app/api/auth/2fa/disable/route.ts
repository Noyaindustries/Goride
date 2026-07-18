import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { disableTwoFactor, verifyTotpCode } from "@/lib/auth/two-factor";
import { decryptSensitive, isEncrypted } from "@/lib/security/encryption";
import { verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as { password?: string; code?: string };
    if (!body.password || !body.code) {
      return NextResponse.json({ error: "Mot de passe et code 2FA requis." }, { status: 400 });
    }
    const fresh = await prisma.user.findUnique({ where: { id: user.id } });
    if (
      !fresh?.twoFactorSecret ||
      !fresh.passwordHash ||
      !(await verifyPassword(body.password, fresh.passwordHash))
    ) {
      return NextResponse.json({ error: "Mot de passe incorrect." }, { status: 401 });
    }
    const secret = isEncrypted(fresh.twoFactorSecret)
      ? decryptSensitive(fresh.twoFactorSecret)
      : fresh.twoFactorSecret;
    if (!verifyTotpCode(secret, body.code)) {
      return NextResponse.json({ error: "Code 2FA invalide." }, { status: 401 });
    }
    await disableTwoFactor(user.id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
