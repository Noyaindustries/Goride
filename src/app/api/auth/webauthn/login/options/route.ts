import { NextRequest, NextResponse } from "next/server";
import { setChallengeCookie } from "@/lib/auth/challenge-cookie";
import { getAuthenticationOptions, getAuthenticationOptionsForUser } from "@/lib/auth/webauthn";
import { webAuthnContextFromRequest } from "@/lib/auth/webauthn-request";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { email?: string };
    const email = body.email?.trim().toLowerCase();
    const clientContext = webAuthnContextFromRequest(request);
    if (request.headers.get("X-GoRide-Client") === "1" && !clientContext) {
      return NextResponse.json(
        { error: "Origine WebAuthn non autorisée pour l'app mobile." },
        { status: 400 },
      );
    }
    let options;
    if (email) {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return NextResponse.json({ error: "Aucune empreinte enregistrée pour ce compte." }, { status: 404 });
      }
      options = await getAuthenticationOptionsForUser(user.id, clientContext);
    } else {
      options = await getAuthenticationOptions(clientContext);
    }
    await setChallengeCookie(options.challenge);
    return NextResponse.json(options);
  } catch (error) {
    console.error("[webauthn/login/options]", error);
    return NextResponse.json({ error: "Options indisponibles." }, { status: 500 });
  }
}
