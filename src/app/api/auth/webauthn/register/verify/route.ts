import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { verifyRegistration } from "@/lib/auth/webauthn";
import { consumeWebAuthnChallenge } from "@/lib/auth/webauthn-challenge";
import { webAuthnContextFromRequest } from "@/lib/auth/webauthn-request";

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as {
      response: Parameters<typeof verifyRegistration>[1];
      deviceName?: string;
      challenge?: string;
    };
    const clientContext = webAuthnContextFromRequest(request);
    const challenge = await consumeWebAuthnChallenge(request, body.challenge);
    if (!challenge) {
      return NextResponse.json({ error: "Défi WebAuthn expiré." }, { status: 400 });
    }
    const ok = await verifyRegistration(
      user.id,
      body.response,
      challenge,
      body.deviceName,
      clientContext,
    );
    if (!ok) {
      return NextResponse.json({ error: "Enregistrement biométrique échoué." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
