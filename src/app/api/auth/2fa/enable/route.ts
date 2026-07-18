import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { enableTwoFactor } from "@/lib/auth/two-factor";

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as { secret?: string; code?: string };
    if (!body.secret || !body.code) {
      return NextResponse.json({ error: "Secret et code requis." }, { status: 400 });
    }
    const result = await enableTwoFactor(user.id, body.secret, body.code);
    if (!result) {
      return NextResponse.json({ error: "Code invalide." }, { status: 400 });
    }
    return NextResponse.json({
      ok: true,
      backupCodes: result.backupCodes,
      message: "Authentification à deux facteurs activée.",
    });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
