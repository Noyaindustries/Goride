import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { CHECKOUT_CONFIG } from "@/lib/checkout/config";
import { saveCheckoutMedia } from "@/lib/checkout/storage";
import { submitReturnInspection } from "@/lib/checkout/service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id: bookingId } = await params;
    const form = await request.formData();

    const notes = form.get("notes")?.toString();
    const checklistRaw = form.get("checklist")?.toString();
    const fuelRaw = form.get("fuelAtReturn")?.toString();
    const odometerRaw = form.get("odometerAtReturn")?.toString();

    let checklist: { id: string; checked: boolean }[] = [];
    if (checklistRaw) {
      checklist = JSON.parse(checklistRaw) as { id: string; checked: boolean }[];
    }

    const fuelAtReturn = fuelRaw ? Number(fuelRaw) : NaN;
    if (Number.isNaN(fuelAtReturn)) {
      return NextResponse.json({ error: "Niveau carburant requis." }, { status: 400 });
    }

    const photoPaths: string[] = [];
    const videoPaths: string[] = [];
    let photoIndex = 0;
    let videoIndex = 0;

    for (const [key, value] of form.entries()) {
      if (!(value instanceof File) || value.size === 0) continue;
      if (key.startsWith("photo")) {
        if (value.size > CHECKOUT_CONFIG.maxPhotoBytes) {
          return NextResponse.json({ error: "Photo trop volumineuse (max 8 Mo)." }, { status: 400 });
        }
        const buffer = Buffer.from(await value.arrayBuffer());
        photoPaths.push(
          await saveCheckoutMedia(bookingId, "photo", photoIndex++, buffer, value.type || "image/jpeg"),
        );
      } else if (key.startsWith("video")) {
        if (value.size > CHECKOUT_CONFIG.maxVideoBytes) {
          return NextResponse.json({ error: "Vidéo trop volumineuse (max 50 Mo)." }, { status: 400 });
        }
        const buffer = Buffer.from(await value.arrayBuffer());
        videoPaths.push(
          await saveCheckoutMedia(bookingId, "video", videoIndex++, buffer, value.type || "video/mp4"),
        );
      }
    }

    const result = await submitReturnInspection({
      bookingId,
      userId: user.id,
      photoPaths,
      videoPaths,
      checklist,
      notes,
      fuelAtReturn,
      odometerAtReturn: odometerRaw ? Number(odometerRaw) : undefined,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Inspection impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
