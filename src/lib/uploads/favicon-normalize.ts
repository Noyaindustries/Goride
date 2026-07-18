import "server-only";

import { assertImageBuffer } from "@/lib/uploads/image-bytes";

const FAVICON_MAX_EDGE = 32;

function isSvgBuffer(buffer: Buffer): boolean {
  const head = buffer.subarray(0, 512).toString("utf8").trimStart();
  return head.startsWith("<svg") || head.startsWith("<?xml");
}

function isIcoBuffer(buffer: Buffer): boolean {
  return (
    buffer.length >= 4 &&
    buffer[0] === 0 &&
    buffer[1] === 0 &&
    buffer[2] === 1 &&
    buffer[3] === 0
  );
}

export function normalizeFaviconMime(buffer: Buffer, declared?: string): string {
  const declaredNorm = declared?.toLowerCase().split(";")[0]?.trim();
  if (declaredNorm === "image/svg+xml" || isSvgBuffer(buffer)) {
    if (!isSvgBuffer(buffer)) {
      throw new Error("Fichier SVG invalide.");
    }
    return "image/svg+xml";
  }
  if (declaredNorm === "image/x-icon" || declaredNorm === "image/vnd.microsoft.icon" || isIcoBuffer(buffer)) {
    if (!isIcoBuffer(buffer)) {
      throw new Error("Fichier ICO invalide.");
    }
    return "image/x-icon";
  }
  return assertImageBuffer(buffer);
}

/** Réduit les favicons raster trop grands (ex. 2000×2000) pour l’onglet navigateur. */
export async function prepareFaviconRaster(
  buffer: Buffer,
  mime: string,
): Promise<{ buffer: Buffer; mime: string }> {
  if (mime === "image/svg+xml" || mime === "image/x-icon") {
    return { buffer, mime };
  }

  try {
    const sharp = (await import("sharp")).default;
    const meta = await sharp(buffer).metadata();
    const width = meta.width ?? 0;
    const height = meta.height ?? 0;

    if (width > 0 && width <= FAVICON_MAX_EDGE && height > 0 && height <= FAVICON_MAX_EDGE) {
      return { buffer, mime };
    }

    const resized = await sharp(buffer)
      .resize(FAVICON_MAX_EDGE, FAVICON_MAX_EDGE, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer();

    return { buffer: resized, mime: "image/png" };
  } catch {
    return { buffer, mime };
  }
}
