/** Chemins servis dynamiquement par l'app — pas d'optimisation next/image. */
export function shouldUnoptimizeImageSrc(src: string): boolean {
  const trimmed = src.trim();
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("/api/") ||
    trimmed.includes("/api/fleet/vehicle-photos") ||
    trimmed.startsWith("/api/media/blob") ||
    trimmed.includes(".public.blob.vercel-storage.com") ||
    trimmed.includes(".private.blob.vercel-storage.com")
  );
}
