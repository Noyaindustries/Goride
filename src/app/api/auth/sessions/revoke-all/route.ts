import { NextResponse } from "next/server";
import { requireAuthUserId } from "@/lib/auth";
import { hashSessionToken, revokeAllSessionsExcept } from "@/lib/auth/session-manager";
import { getSessionToken } from "@/lib/session";

export async function POST() {
  try {
    const userId = await requireAuthUserId();
    const token = await getSessionToken();
    const except = token ? hashSessionToken(token) : undefined;
    const count = await revokeAllSessionsExcept(userId, except);
    return NextResponse.json({ ok: true, revokedCount: count });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
