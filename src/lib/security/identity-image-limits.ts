/** ~4 Mo en base64 (aligné sur la recherche par image). */
export const MAX_IDENTITY_BASE64_CHARS = 6_000_000;

export const MAX_IDENTITY_IMAGE_BYTES = 4 * 1024 * 1024;

export function validateIdentityBase64Image(
  base64: string,
  label: string,
): { ok: true; buffer: Buffer } | { ok: false; error: string } {
  if (!base64 || typeof base64 !== "string") {
    return { ok: false, error: `${label} requis.` };
  }
  if (base64.length > MAX_IDENTITY_BASE64_CHARS) {
    return { ok: false, error: `${label} trop volumineux.` };
  }

  const match = base64.match(/^data:image\/(\w+);base64,(.+)$/);
  const ext = match?.[1]?.toLowerCase();
  const data = match?.[2] ?? base64;

  if (ext && !["jpeg", "jpg", "png", "webp"].includes(ext)) {
    return { ok: false, error: `${label} : format non supporté.` };
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(data, "base64");
  } catch {
    return { ok: false, error: `${label} invalide.` };
  }

  if (buffer.length === 0 || buffer.length > MAX_IDENTITY_IMAGE_BYTES) {
    return { ok: false, error: `${label} trop volumineux (max 4 Mo).` };
  }

  return { ok: true, buffer };
}
