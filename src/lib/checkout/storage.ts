import { mkdir, writeFile } from "fs/promises";
import path from "path";
import {
  resolveUploadRoot,
  sanitizeUploadSegment,
  underUploadRoot,
} from "@/lib/uploads/path";
import { resolvePathUnderRoot } from "@/lib/uploads/path-security";

const DEFAULT_CHECKOUT_UPLOAD_DIR = "data/checkout-uploads";

export function checkoutUploadRoot(): string {
  const override = process.env.CHECKOUT_UPLOAD_DIR ?? process.env.CHECKIN_UPLOAD_DIR;
  return resolveUploadRoot(override, DEFAULT_CHECKOUT_UPLOAD_DIR);
}

export async function saveCheckoutMedia(
  bookingId: string,
  kind: "photo" | "video",
  index: number,
  buffer: Buffer,
  mime: string,
): Promise<string> {
  let ext = "jpg";
  if (kind === "video") {
    ext = mime.includes("webm") ? "webm" : mime.includes("mp4") ? "mp4" : "mov";
  } else {
    ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
  }

  const rel = path.join(
    sanitizeUploadSegment(bookingId),
    `${kind}-${index}-${Date.now()}.${ext}`,
  );
  const full = underUploadRoot(checkoutUploadRoot(), rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buffer);
  return rel.replace(/\\/g, "/");
}

export function resolveCheckoutMediaPath(relative: string): string | null {
  return resolvePathUnderRoot(checkoutUploadRoot(), relative);
}
