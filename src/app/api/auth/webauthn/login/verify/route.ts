import { NextRequest, NextResponse } from "next/server";
import { jsonWithSession } from "@/lib/auth/login";
import { sessionMetaFromRequest } from "@/lib/auth/request-meta";
import { verifyAuthentication } from "@/lib/auth/webauthn";
import { consumeWebAuthnChallenge } from "@/lib/auth/webauthn-challenge";
import { webAuthnContextFromRequest } from "@/lib/auth/webauthn-request";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      response: Parameters<typeof verifyAuthentication>[0];
      challenge?: string;
    };
    const clientContext = webAuthnContextFromRequest(request);
    const challenge = await consumeWebAuthnChallenge(request, body.challenge);
    if (!challenge) {
      return NextResponse.json({ error: "Défi WebAuthn expiré." }, { status: 400 });
    }
    const userId = await verifyAuthentication(body.response, challenge, clientContext);
    if (!userId) {
      return NextResponse.json({ error: "Authentification biométrique échouée." }, { status: 401 });
    }
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
    }
    if (user.twoFactorEnabled) {
      const { createPending2FaToken } = await import("@/lib/auth/pending-2fa");
      const pendingToken = await createPending2FaToken(user.id);
      return NextResponse.json({ requiresTwoFactor: true, pendingToken });
    }
    return jsonWithSession(user, sessionMetaFromRequest(request), undefined, request);
  } catch (error) {
    console.error("[webauthn/login/verify]", error);
    return NextResponse.json({ error: "Connexion biométrique impossible." }, { status: 500 });
  }
}
