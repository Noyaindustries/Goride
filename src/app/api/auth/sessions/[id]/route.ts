import { NextResponse } from "next/server";
import { requireAuthUserId } from "@/lib/auth";
import { revokeSessionById } from "@/lib/auth/session-manager";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const userId = await requireAuthUserId();
    const { id } = await context.params;
    const ok = await revokeSessionById(userId, id);
    if (!ok) {
      return NextResponse.json({ error: "Session introuvable." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
