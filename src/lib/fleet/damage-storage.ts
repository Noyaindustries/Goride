import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { resolvePathUnderRoot } from "@/lib/uploads/path-security";
import { resolveUploadRoot, sanitizeUploadSegment, underUploadRoot } from "@/lib/uploads/path";

const DEFAULT_DAMAGE_UPLOAD_DIR = "data/vehicle-damages";

export function damageUploadRoot(): string {
  return resolveUploadRoot(process.env.VEHICLE_DAMAGE_UPLOAD_DIR, DEFAULT_DAMAGE_UPLOAD_DIR);
}

export async function saveDamagePhoto(
  vehicleId: string,
  damageId: string,
  index: number,
  buffer: Buffer,
  mime: string,
): Promise<string> {
  const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
  const rel = path.join(
    sanitizeUploadSegment(vehicleId),
    `${sanitizeUploadSegment(damageId)}-${index}.${ext}`,
  );
  const full = underUploadRoot(damageUploadRoot(), rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buffer);
  return rel.replace(/\\/g, "/");
}

export function resolveDamagePhotoPath(relative: string): string | null {
  return resolvePathUnderRoot(damageUploadRoot(), relative);
}
