import "server-only";

import { readFile } from "fs/promises";
import { NextResponse } from "next/server";
import path from "path";

export type ServeLocalFileOptions = {
  fullPath: string;
  contentType: string;
  download?: boolean;
  downloadFilename?: string;
  cacheControl?: string;
};

export async function serveLocalFile(
  options: ServeLocalFileOptions,
): Promise<NextResponse> {
  const {
    fullPath,
    contentType,
    download,
    downloadFilename,
    cacheControl = "private, max-age=3600",
  } = options;

  try {
    const buffer = await readFile(fullPath);
    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
    };

    if (download) {
      const name =
        downloadFilename?.trim() ||
        path.basename(fullPath) ||
        "fichier";
      headers["Content-Disposition"] = `attachment; filename="${encodeFilename(name)}"`;
    }

    return new NextResponse(buffer, { headers });
  } catch {
    return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
  }
}

function encodeFilename(name: string): string {
  return name.replace(/[^\w.\-()+ ]/g, "_");
}
