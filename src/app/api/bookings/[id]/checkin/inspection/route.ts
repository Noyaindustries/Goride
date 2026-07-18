import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { CHECKIN_CONFIG } from "@/lib/checkin/config";
import { saveCheckinMedia } from "@/lib/checkin/storage";
import { submitInspection } from "@/lib/checkin/service";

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
    let checklist: { id: string; checked: boolean }[] = [];
    if (checklistRaw) {
      checklist = JSON.parse(checklistRaw) as { id: string; checked: boolean }[];
    }

    const photoPaths: string[] = [];
    const videoPaths: string[] = [];
    let photoIndex = 0;
    let videoIndex = 0;

    for (const [key, value] of form.entries()) {
      if (!(value instanceof File) || value.size === 0) continue;
      if (key.startsWith("photo")) {
        if (value.size > CHECKIN_CONFIG.maxPhotoBytes) {
          return NextResponse.json({ error: "Photo trop volumineuse (max 8 Mo)." }, { status: 400 });
        }
        const buffer = Buffer.from(await value.arrayBuffer());
        photoPaths.push(
          await saveCheckinMedia(bookingId, "photo", photoIndex++, buffer, value.type || "image/jpeg"),
        );
      } else if (key.startsWith("video")) {
        if (value.size > CHECKIN_CONFIG.maxVideoBytes) {
          return NextResponse.json({ error: "Vidéo trop volumineuse (max 50 Mo)." }, { status: 400 });
        }
        const buffer = Buffer.from(await value.arrayBuffer());
        videoPaths.push(
          await saveCheckinMedia(bookingId, "video", videoIndex++, buffer, value.type || "video/mp4"),
        );
      }
    }

    await submitInspection({
      bookingId,
      userId: user.id,
      photoPaths,
      videoPaths,
      checklist,
      notes,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Inspection impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
