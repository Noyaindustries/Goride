import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { unlockVirtualKey } from "@/lib/checkin/service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id: bookingId } = await params;
    const body = (await request.json()) as {
      method?: "qr" | "bluetooth";
      pin?: string;
    };

    await unlockVirtualKey({
      bookingId,
      userId: user.id,
      method: body.method === "bluetooth" ? "bluetooth" : "qr",
      pin: body.pin,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Déverrouillage impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
