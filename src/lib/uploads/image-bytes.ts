export type DetectedImageMime = "image/jpeg" | "image/png" | "image/webp";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function detectImageMime(buffer: Buffer): DetectedImageMime | null {
  if (buffer.length < 12) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return "image/png";
  }

  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

function normalizeDeclaredMime(mime: string | undefined): DetectedImageMime | null {
  if (!mime) return null;
  const m = mime.toLowerCase().split(";")[0]?.trim();
  if (m === "image/jpg" || m === "image/jpeg" || m === "image/pjpeg") return "image/jpeg";
  if (m === "image/png") return "image/png";
  if (m === "image/webp") return "image/webp";
  return null;
}

/** Valide le contenu binaire ; le MIME déclaré doit correspondre si fourni. */
export function assertImageBuffer(buffer: Buffer, declaredMime?: string): DetectedImageMime {
  const detected = detectImageMime(buffer);
  if (!detected) {
    throw new Error("Le fichier n'est pas une image JPEG, PNG ou WebP valide.");
  }

  const declared = normalizeDeclaredMime(declaredMime);
  if (declared && declared !== detected) {
    throw new Error("Le type déclaré ne correspond pas au contenu du fichier.");
  }

  return detected;
}
