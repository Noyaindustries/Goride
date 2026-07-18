import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { getOrCreateConsent, updateConsent } from "@/lib/security/privacy";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const consent = await getOrCreateConsent(user.id);
    return NextResponse.json(consent);
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as {
      marketing?: boolean;
      analytics?: boolean;
      ccpaDoNotSell?: boolean;
      gdprLawfulBasis?: string;
    };
    const consent = await updateConsent(user.id, body);
    return NextResponse.json(consent);
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
