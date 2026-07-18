import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { assertImageBuffer } from "@/lib/uploads/image-bytes";
import { resolvePathUnderRoot } from "@/lib/uploads/path-security";
import { resolveUploadRoot, underUploadRoot } from "@/lib/uploads/path";

const DEFAULT_DIR = "data/chauffeur-assets";
export const MAX_CHAUFFEUR_PHOTO_BYTES = 4 * 1024 * 1024;
export const MAX_CHAUFFEUR_ATTACHMENT_BYTES = 8 * 1024 * 1024;

const PHOTO_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const ATTACHMENT_MIME = new Set([
  ...PHOTO_MIME,
  "application/pdf",
  "image/jpg",
]);

export function chauffeurAssetUploadRoot(): string {
  return resolveUploadRoot(process.env.CHAUFFEUR_ASSET_UPLOAD_DIR, DEFAULT_DIR);
}

export function chauffeurAssetPublicUrl(relativePath: string): string {
  return `/api/admin/hr/chauffeur-assets?f=${encodeURIComponent(relativePath)}`;
}

export function resolveChauffeurAssetPath(relative: string): string | null {
  return resolvePathUnderRoot(chauffeurAssetUploadRoot(), relative);
}

export function isChauffeurAssetUrl(url: string): boolean {
  return url.startsWith("/api/admin/hr/chauffeur-assets?f=");
}

function extForMime(mime: string): string {
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("pdf")) return "pdf";
  return "jpg";
}

async function saveFile(
  buffer: Buffer,
  mime: string,
  folder: "photos" | "attachments",
  maxBytes: number,
  allowed: Set<string>,
): Promise<string> {
  if (!allowed.has(mime)) {
    throw new Error("Format de fichier non accepté.");
  }
  if (buffer.length > maxBytes) {
    throw new Error(`Fichier trop volumineux (max ${Math.round(maxBytes / 1024 / 1024)} Mo).`);
  }

  const ext = extForMime(mime);
  const rel = path.join(folder, `${randomUUID()}.${ext}`).replace(/\\/g, "/");
  const full = underUploadRoot(chauffeurAssetUploadRoot(), rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buffer);
  return chauffeurAssetPublicUrl(rel);
}

export async function saveChauffeurPhoto(buffer: Buffer, mime: string): Promise<string> {
  const detected = assertImageBuffer(buffer, mime);
  return saveFile(buffer, detected, "photos", MAX_CHAUFFEUR_PHOTO_BYTES, PHOTO_MIME);
}

export async function saveChauffeurAttachment(buffer: Buffer, mime: string): Promise<string> {
  const normalized = mime === "image/jpg" ? "image/jpeg" : mime;
  return saveFile(buffer, normalized, "attachments", MAX_CHAUFFEUR_ATTACHMENT_BYTES, ATTACHMENT_MIME);
}

export function contentTypeForAsset(relativePath: string): string {
  const ext = path.extname(relativePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".pdf") return "application/pdf";
  return "image/jpeg";
}
