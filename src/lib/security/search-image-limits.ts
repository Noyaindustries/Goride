const MAX_BASE64_CHARS = 6_000_000;

export function validateSearchImagePayload(body: unknown):
  | { ok: true; image: string; mimeType: string }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Corps de requête invalide." };
  }

  const raw = body as Record<string, unknown>;
  const image = typeof raw.image === "string" ? raw.image.trim() : "";
  if (!image) {
    return { ok: false, error: "Image requise (base64)." };
  }
  if (image.length > MAX_BASE64_CHARS) {
    return { ok: false, error: "Image trop volumineuse." };
  }

  const mimeType =
    typeof raw.mimeType === "string" && /^image\/(jpeg|png|webp|gif)$/i.test(raw.mimeType)
      ? raw.mimeType
      : "image/jpeg";

  return { ok: true, image, mimeType };
}
