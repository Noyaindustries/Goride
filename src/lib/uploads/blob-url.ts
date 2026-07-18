/** URL hébergée sur Vercel Blob (store public ou private). */
export function isVercelBlobStorageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed.startsWith("https://")) return false;
  try {
    const host = new URL(trimmed).hostname;
    return (
      host.endsWith(".public.blob.vercel-storage.com") ||
      host.endsWith(".private.blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

export function isPrivateBlobStorageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed.startsWith("https://")) return false;
  try {
    return new URL(trimmed).hostname.endsWith(".private.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

/** URL affichable dans `<img>` (proxy si blob privé). */
export function vehicleImageDisplayUrl(url: string | null | undefined): string {
  if (!url?.trim()) return "";
  const u = url.trim();
  if (isPrivateBlobStorageUrl(u)) {
    return `/api/media/blob?u=${encodeURIComponent(u)}`;
  }
  return u;
}

/** Détection d’URL Vercel Blob publique — utilisable côté client et serveur. */
export function isPublicBlobStorageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed.startsWith("https://")) return false;
  try {
    const host = new URL(trimmed).hostname;
    return host.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}
