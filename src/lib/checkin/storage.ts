import { mkdir, writeFile } from "fs/promises";
import path from "path";
import {
  resolveUploadRoot,
  sanitizeUploadSegment,
  underUploadRoot,
} from "@/lib/uploads/path";
import { resolvePathUnderRoot } from "@/lib/uploads/path-security";

const DEFAULT_CHECKIN_UPLOAD_DIR = "data/checkin-uploads";

export function checkinUploadRoot(): string {
  return resolveUploadRoot(process.env.CHECKIN_UPLOAD_DIR, DEFAULT_CHECKIN_UPLOAD_DIR);
}

export async function saveCheckinMedia(
  bookingId: string,
  kind: "photo" | "video" | "signature",
  index: number,
  buffer: Buffer,
  mime: string,
): Promise<string> {
  let ext = "jpg";
  if (kind === "video") {
    ext = mime.includes("webm") ? "webm" : mime.includes("mp4") ? "mp4" : "mov";
  } else if (kind === "signature") {
    ext = mime.includes("png") ? "png" : "jpg";
  } else {
    ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
  }

  const rel = path.join(
    sanitizeUploadSegment(bookingId),
    `${kind}-${index}-${Date.now()}.${ext}`,
  );
  const full = underUploadRoot(checkinUploadRoot(), rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buffer);
  return rel.replace(/\\/g, "/");
}

export function resolveCheckinMediaPath(relative: string): string | null {
  return resolvePathUnderRoot(checkinUploadRoot(), relative);
}
