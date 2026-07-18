import { mkdir, writeFile } from "fs/promises";
import { validateIdentityBase64Image } from "@/lib/security/identity-image-limits";
import {
  cwdPath,
  pathRelativeToCwd,
  resolveUploadRoot,
  sanitizeUploadSegment,
  underUploadRoot,
} from "@/lib/uploads/path";
import { resolvePathUnderRoot } from "@/lib/uploads/path-security";
import path from "path";

const DEFAULT_IDENTITY_UPLOAD_DIR = "data/identity-uploads";

export type IdentityMediaKind = "front" | "back" | "selfie";

export function identityUploadRoot(): string {
  return resolveUploadRoot(process.env.IDENTITY_UPLOAD_DIR, DEFAULT_IDENTITY_UPLOAD_DIR);
}

/** Chemin absolu d’un fichier enregistré (valeur DB = chemin relatif au cwd). */
export function resolveIdentityMediaPath(storedPath: string): string | null {
  const normalized = storedPath.replace(/\\/g, "/");
  const fullFromCwd = resolvePathUnderRoot(cwdPath(), normalized);
  if (!fullFromCwd) return null;

  const rootResolved = path.resolve(identityUploadRoot());
  if (fullFromCwd !== rootResolved && !fullFromCwd.startsWith(`${rootResolved}${path.sep}`)) {
    return null;
  }
  return fullFromCwd;
}

export function contentTypeForIdentityMedia(storedPath: string): string {
  const ext = storedPath.split(".").pop()?.toLowerCase();
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  return "image/jpeg";
}

export async function saveIdentityImage(
  userId: string,
  verificationId: string,
  kind: "front" | "back" | "selfie",
  base64: string,
): Promise<string> {
  const validated = validateIdentityBase64Image(base64, kind);
  if (!validated.ok) {
    throw new Error(validated.error);
  }
  const buffer = validated.buffer;
  const match = base64.match(/^data:image\/(\w+);base64,(.+)$/);
  const ext = match?.[1] ?? "jpeg";

  const root = identityUploadRoot();
  const safeUserId = sanitizeUploadSegment(userId);
  const safeVerificationId = sanitizeUploadSegment(verificationId);
  const filename = `${kind}.${ext}`;
  const dir = underUploadRoot(root, safeUserId, safeVerificationId);
  await mkdir(dir, { recursive: true });
  const fullPath = underUploadRoot(root, safeUserId, safeVerificationId, filename);
  await writeFile(fullPath, buffer);
  return pathRelativeToCwd(fullPath);
}
