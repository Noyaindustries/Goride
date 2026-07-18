import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { generateTotpSecret } from "@/lib/auth/two-factor";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    if (user.twoFactorEnabled) {
      return NextResponse.json({ error: "La 2FA est déjà activée." }, { status: 400 });
    }
    const { secret, uri } = generateTotpSecret(user.email);
    return NextResponse.json({ secret, uri });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
