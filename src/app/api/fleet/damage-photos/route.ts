import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { UserRole } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { resolveDamagePhotoPath } from "@/lib/fleet/damage-storage";
import { isPublicDamagePhotoPath } from "@/lib/security/public-catalog-vehicle";

export async function GET(request: NextRequest) {
  const file = request.nextUrl.searchParams.get("f");
  if (!file) {
    return NextResponse.json({ error: "Fichier manquant" }, { status: 400 });
  }

  const user = await getCurrentUser();
  const isAdmin = user?.role === UserRole.admin;
  const publicOk = await isPublicDamagePhotoPath(file);

  if (!isAdmin && !publicOk) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const full = resolveDamagePhotoPath(file);
  if (!full) {
    return NextResponse.json({ error: "Chemin invalide" }, { status: 400 });
  }

  try {
    const buffer = await readFile(full);
    const ext = path.extname(full).toLowerCase();
    const type =
      ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": type,
        "Cache-Control": publicOk ? "public, max-age=3600" : "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Photo introuvable" }, { status: 404 });
  }
}
