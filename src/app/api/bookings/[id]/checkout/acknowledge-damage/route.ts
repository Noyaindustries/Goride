import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { acknowledgeDamageReview } from "@/lib/checkout/service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id } = await params;
    await acknowledgeDamageReview(id, user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Action impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
