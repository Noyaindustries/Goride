import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { setRemoteLock } from "@/lib/rental/session";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { bookingId } = await params;
    const body = (await request.json()) as { locked?: boolean };
    if (typeof body.locked !== "boolean") {
      return NextResponse.json({ error: "Champ locked requis." }, { status: 400 });
    }
    const result = await setRemoteLock(user.id, bookingId, body.locked);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Action impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
