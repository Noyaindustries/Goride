/** Déduit le type MIME d’une icône à partir de l’URL (sans query string). */
export function faviconMimeFromUrl(url: string): string {
  const path = url.split("?")[0]?.toLowerCase() ?? "";
  if (path.endsWith(".svg")) return "image/svg+xml";
  if (path.endsWith(".png")) return "image/png";
  if (path.endsWith(".webp")) return "image/webp";
  if (path.endsWith(".ico")) return "image/x-icon";
  return "image/png";
}

/** Évite le cache navigateur après changement de favicon. */
export function faviconHrefWithCacheBust(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return trimmed;
  const sep = trimmed.includes("?") ? "&" : "?";
  return `${trimmed}${sep}v=${Date.now()}`;
}
