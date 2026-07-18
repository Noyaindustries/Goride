import { NextRequest, NextResponse } from "next/server";
import { authErrorResponse } from "@/lib/api-auth-errors";
import { requireAdmin } from "@/lib/auth";
import {
  MAX_CHAUFFEUR_ATTACHMENT_BYTES,
  MAX_CHAUFFEUR_PHOTO_BYTES,
  saveChauffeurAttachment,
  saveChauffeurPhoto,
} from "@/lib/admin/chauffeur-asset-storage";
import { checkRateLimit } from "@/lib/rate-limit";

const MAX_ATTACHMENTS = 6;
const RATE_MAX = 30;
const RATE_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();

    const rate = checkRateLimit(`admin-chauffeur-upload:${admin.id}`, RATE_MAX, RATE_WINDOW_MS);
    if (!rate.ok) {
      return NextResponse.json(
        { error: "Trop de téléversements. Réessayez dans quelques minutes." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        },
      );
    }

    const formData = await request.formData();
    const kind = formData.get("kind");

    if (kind === "photo") {
      const file = formData.get("photo");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Photo manquante." }, { status: 400 });
      }
      if (file.size > MAX_CHAUFFEUR_PHOTO_BYTES) {
        return NextResponse.json({ error: "Photo trop volumineuse (max 4 Mo)." }, { status: 400 });
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      const url = await saveChauffeurPhoto(buffer, file.type || "image/jpeg");
      return NextResponse.json({ url });
    }

    if (kind === "attachments") {
      const files = formData.getAll("files").filter((v): v is File => v instanceof File);
      if (files.length === 0) {
        return NextResponse.json({ error: "Aucune pièce jointe." }, { status: 400 });
      }
      if (files.length > MAX_ATTACHMENTS) {
        return NextResponse.json(
          { error: `Maximum ${MAX_ATTACHMENTS} fichiers par envoi.` },
          { status: 400 },
        );
      }
      const urls: string[] = [];
      for (const file of files) {
        if (file.size > MAX_CHAUFFEUR_ATTACHMENT_BYTES) {
          return NextResponse.json(
            { error: "Chaque pièce jointe doit faire moins de 8 Mo." },
            { status: 400 },
          );
        }
        const buffer = Buffer.from(await file.arrayBuffer());
        urls.push(await saveChauffeurAttachment(buffer, file.type || "application/pdf"));
      }
      return NextResponse.json({ urls });
    }

    return NextResponse.json({ error: "Type d'envoi invalide." }, { status: 400 });
  } catch (error) {
    const auth = authErrorResponse(error);
    if (auth) return auth;

    const message = error instanceof Error ? error.message : "Téléversement impossible.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
