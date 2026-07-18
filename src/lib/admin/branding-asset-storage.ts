import "server-only";

import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { formatBlobPutError, putPublicVehiclePhotoBlob } from "@/lib/uploads/blob-put";
import { hasBlobStorageForUpload } from "@/lib/uploads/blob-storage";
import { assertImageBuffer } from "@/lib/uploads/image-bytes";
import {
  normalizeFaviconMime,
  prepareFaviconRaster,
} from "@/lib/uploads/favicon-normalize";
import {
  isVercelDeployment,
  PhotoStorageConfigError,
} from "@/lib/uploads/photo-storage-errors";
import { resolvePathUnderRoot } from "@/lib/uploads/path-security";
import { resolveUploadRoot, underUploadRoot } from "@/lib/uploads/path";

const DEFAULT_DIR = "data/branding-assets";
export const MAX_BRANDING_FAVICON_BYTES = 512 * 1024;
export const MAX_BRANDING_LOGO_BYTES = 2 * 1024 * 1024;

const LOGO_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export function brandingAssetUploadRoot(): string {
  return resolveUploadRoot(process.env.BRANDING_ASSET_UPLOAD_DIR, DEFAULT_DIR);
}

export function brandingAssetPublicUrl(relativePath: string): string {
  return `/api/public/branding-asset?f=${encodeURIComponent(relativePath)}`;
}

export function isBrandingAssetUrl(url: string): boolean {
  return url.startsWith("/api/public/branding-asset?f=");
}

export function resolveBrandingAssetPath(relative: string): string | null {
  return resolvePathUnderRoot(brandingAssetUploadRoot(), relative);
}

function extForMime(mime: string): string {
  if (mime.includes("svg")) return "svg";
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("icon") || mime.includes("ico")) return "ico";
  return "jpg";
}

async function saveAsset(
  buffer: Buffer,
  mime: string,
  folder: "favicons" | "logos",
  maxBytes: number,
): Promise<string> {
  if (buffer.length > maxBytes) {
    throw new Error(`Fichier trop volumineux (max ${Math.round(maxBytes / 1024)} Ko).`);
  }

  const ext = extForMime(mime);
  const blobPath = `branding-assets/${folder}/${randomUUID()}.${ext}`;

  if (hasBlobStorageForUpload()) {
    try {
      const blob = await putPublicVehiclePhotoBlob(blobPath, buffer, mime);
      return blob.url;
    } catch (error) {
      if (isVercelDeployment()) {
        throw new PhotoStorageConfigError(formatBlobPutError(error));
      }
      /* En local : token Blob invalide ou store absent → stockage disque. */
    }
  }

  if (isVercelDeployment()) {
    throw new PhotoStorageConfigError(
      "Stockage branding indisponible : liez un store Vercel Blob au projet (BLOB_STORE_ID ou BLOB_READ_WRITE_TOKEN), puis redéployez.",
    );
  }

  const rel = path.join(folder, `${randomUUID()}.${ext}`).replace(/\\/g, "/");
  const full = underUploadRoot(brandingAssetUploadRoot(), rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buffer);
  return brandingAssetPublicUrl(rel);
}

export async function saveBrandingFavicon(buffer: Buffer, mime?: string): Promise<string> {
  const normalized = normalizeFaviconMime(buffer, mime);
  const prepared = await prepareFaviconRaster(buffer, normalized);
  return saveAsset(prepared.buffer, prepared.mime, "favicons", MAX_BRANDING_FAVICON_BYTES);
}

export async function saveBrandingLogo(buffer: Buffer, _mime?: string): Promise<string> {
  const detected = assertImageBuffer(buffer);
  if (!LOGO_MIME.has(detected)) {
    throw new Error("Format logo non accepté (JPEG, PNG ou WebP).");
  }
  return saveAsset(buffer, detected, "logos", MAX_BRANDING_LOGO_BYTES);
}

export function contentTypeForBrandingAsset(relativePath: string): string {
  const ext = path.extname(relativePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".svg") return "image/svg+xml";
  if (ext === ".ico") return "image/x-icon";
  return "image/jpeg";
}
