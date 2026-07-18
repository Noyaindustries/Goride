import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { requireAdmin } from "@/lib/auth";
import {
  contentTypeForAsset,
  resolveChauffeurAssetPath,
} from "@/lib/admin/chauffeur-asset-storage";
import { serveLocalFile } from "@/lib/http/serve-local-file";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const file = request.nextUrl.searchParams.get("f");
    if (!file) {
      return NextResponse.json({ error: "Fichier manquant" }, { status: 400 });
    }

    const full = resolveChauffeurAssetPath(file);
    if (!full) {
      return NextResponse.json({ error: "Chemin invalide" }, { status: 400 });
    }

    const download = request.nextUrl.searchParams.get("download") === "1";

    return serveLocalFile({
      fullPath: full,
      contentType: contentTypeForAsset(file),
      download,
      downloadFilename: path.basename(file),
      cacheControl: "private, max-age=3600",
    });
  } catch {
    return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
  }
}
