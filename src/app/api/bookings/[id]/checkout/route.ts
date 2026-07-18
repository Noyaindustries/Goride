import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { buildCheckoutState } from "@/lib/checkout/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id } = await params;
    const state = await buildCheckoutState(id, user.id);
    if (!state) {
      return NextResponse.json({ error: "Réservation introuvable" }, { status: 404 });
    }
    return NextResponse.json(state);
  } catch {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
}
