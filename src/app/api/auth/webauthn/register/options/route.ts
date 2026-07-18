import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { setChallengeCookie } from "@/lib/auth/challenge-cookie";
import { getRegistrationOptions } from "@/lib/auth/webauthn";
import { webAuthnContextFromRequest } from "@/lib/auth/webauthn-request";

export async function GET(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const clientContext = webAuthnContextFromRequest(request);
    if (request.headers.get("X-GoRide-Client") === "1" && !clientContext) {
      return NextResponse.json(
        { error: "Origine WebAuthn non autorisée. Rechargez l'app depuis le même réseau." },
        { status: 400 },
      );
    }
    const options = await getRegistrationOptions(user.id, user.email, clientContext);
    await setChallengeCookie(options.challenge);
    return NextResponse.json(options);
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
