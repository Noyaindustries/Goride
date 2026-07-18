import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { requireCurrentUser } from "@/lib/auth";
import { resolveCheckoutMediaPath } from "@/lib/checkout/storage";
import {
  bookingIdFromUploadRelative,
  userCanAccessBookingMedia,
} from "@/lib/security/booking-media-access";

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await requireCurrentUser();
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  const file = request.nextUrl.searchParams.get("f");
  if (!file) {
    return NextResponse.json({ error: "Fichier manquant" }, { status: 400 });
  }

  const bookingId = bookingIdFromUploadRelative(file);
  if (!bookingId) {
    return NextResponse.json({ error: "Chemin invalide" }, { status: 400 });
  }

  const allowed = await userCanAccessBookingMedia(user.id, user.role, bookingId);
  if (!allowed) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const full = resolveCheckoutMediaPath(file);
  if (!full) {
    return NextResponse.json({ error: "Chemin invalide" }, { status: 400 });
  }

  try {
    const buffer = await readFile(full);
    const ext = path.extname(full).toLowerCase();
    const type =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : ext === ".webm"
            ? "video/webm"
            : ext === ".mp4"
              ? "video/mp4"
              : ext === ".mov"
                ? "video/quicktime"
                : "image/jpeg";
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
  }
}
