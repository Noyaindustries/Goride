import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { completeDigitalCheckout } from "@/lib/checkout/service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id } = await params;
    await completeDigitalCheckout(id, user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Finalisation impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
