import { NextRequest, NextResponse } from "next/server";
import path from "path";
import {
  isVehiclePhotoStoragePath,
  resolveVehiclePhotoPath,
} from "@/lib/fleet/vehicle-photo-storage";
import { serveLocalFile } from "@/lib/http/serve-local-file";
import { isVercelDeployment } from "@/lib/uploads/photo-storage-errors";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const file = request.nextUrl.searchParams.get("f");
  if (!file || !isVehiclePhotoStoragePath(file)) {
    return NextResponse.json({ error: "Fichier manquant ou invalide" }, { status: 400 });
  }

  const full = resolveVehiclePhotoPath(file);
  if (!full) {
    return NextResponse.json({ error: "Chemin invalide" }, { status: 400 });
  }

  const ext = path.extname(full).toLowerCase();
  const type =
    ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  const download = request.nextUrl.searchParams.get("download") === "1";

  const served = await serveLocalFile({
    fullPath: full,
    contentType: type,
    download,
    downloadFilename: path.basename(full),
    cacheControl: "public, max-age=86400",
  });

  if (served.status === 404 && isVercelDeployment()) {
    return NextResponse.json(
      {
        error:
          "Fichier introuvable sur le serveur. En production, ré-uploadez la photo depuis l’admin (Vercel Blob requis).",
      },
      { status: 404 },
    );
  }

  return served;
}
