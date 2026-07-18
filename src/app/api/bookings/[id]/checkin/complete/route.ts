import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { completeDigitalCheckin } from "@/lib/checkin/service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id: bookingId } = await params;
    await completeDigitalCheckin(bookingId, user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Finalisation impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
