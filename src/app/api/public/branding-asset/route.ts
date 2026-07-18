import { NextRequest, NextResponse } from "next/server";
import path from "path";
import {
  contentTypeForBrandingAsset,
  resolveBrandingAssetPath,
} from "@/lib/admin/branding-asset-storage";
import { serveLocalFile } from "@/lib/http/serve-local-file";

const ALLOWED_PREFIXES = ["favicons/", "logos/"] as const;

function isAllowedRelative(file: string): boolean {
  const normalized = file.replace(/\\/g, "/").replace(/^\/+/, "");
  if (normalized.includes("..")) return false;
  return ALLOWED_PREFIXES.some((p) => normalized.startsWith(p));
}

export async function GET(request: NextRequest) {
  const file = request.nextUrl.searchParams.get("f");
  if (!file || !isAllowedRelative(file)) {
    return NextResponse.json({ error: "Fichier manquant ou invalide" }, { status: 400 });
  }

  const full = resolveBrandingAssetPath(file);
  if (!full) {
    return NextResponse.json({ error: "Chemin invalide" }, { status: 400 });
  }

  const download = request.nextUrl.searchParams.get("download") === "1";

  return serveLocalFile({
    fullPath: full,
    contentType: contentTypeForBrandingAsset(file),
    download,
    downloadFilename: path.basename(file),
    cacheControl: "public, max-age=86400, stale-while-revalidate=604800",
  });
}
