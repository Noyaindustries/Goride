import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { saveCheckinMedia } from "@/lib/checkin/storage";
import { signContract } from "@/lib/checkin/service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id: bookingId } = await params;
    const body = (await request.json()) as {
      signatureDataUrl?: string;
      accepted?: boolean;
    };

    if (!body.signatureDataUrl?.startsWith("data:image/")) {
      return NextResponse.json({ error: "Signature requise." }, { status: 400 });
    }

    const match = /^data:(image\/[a-z+]+);base64,(.+)$/i.exec(body.signatureDataUrl);
    if (!match) {
      return NextResponse.json({ error: "Format de signature invalide." }, { status: 400 });
    }

    const buffer = Buffer.from(match[2], "base64");
    const signaturePath = await saveCheckinMedia(
      bookingId,
      "signature",
      0,
      buffer,
      match[1],
    );

    await signContract({
      bookingId,
      userId: user.id,
      signaturePath,
      accepted: Boolean(body.accepted),
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Signature impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
