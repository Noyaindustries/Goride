/** Déclenche le téléchargement d’une ressource vers le disque local de l’utilisateur. */
export async function downloadFileFromUrl(
  url: string,
  filename?: string,
): Promise<void> {
  if (!url || typeof window === "undefined") return;

  const target =
    url.startsWith("/") && !url.startsWith("//")
      ? appendDownloadParam(url)
      : url.startsWith("data:")
        ? url
        : url;

  if (target.startsWith("data:")) {
    triggerAnchor(target, filename ?? "fichier");
    return;
  }

  const res = await fetch(target, { credentials: "include" });
  if (!res.ok) {
    throw new Error("Impossible de télécharger le fichier.");
  }

  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const name =
    filename ??
    parseFilenameFromDisposition(res.headers.get("Content-Disposition")) ??
    parseFilenameFromUrl(url) ??
    "fichier";

  try {
    triggerAnchor(blobUrl, name);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
  }
}

function triggerAnchor(href: string, download: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = download;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function parseFilenameFromDisposition(header: string | null): string | null {
  if (!header) return null;
  const match = /filename\*=UTF-8''([^;]+)|filename="([^"]+)"|filename=([^;]+)/i.exec(
    header,
  );
  const raw = match?.[1] ?? match?.[2] ?? match?.[3];
  if (!raw) return null;
  try {
    return decodeURIComponent(raw.trim());
  } catch {
    return raw.trim();
  }
}

function appendDownloadParam(url: string, download = true): string {
  if (!download) return url;
  if (url.startsWith("data:") || url.startsWith("blob:")) return url;
  try {
    const parsed = new URL(url, "http://local");
    parsed.searchParams.set("download", "1");
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}download=1`;
  }
}

function parseFilenameFromUrl(url: string): string | null {
  try {
    const path = new URL(url, window.location.origin).pathname;
    const base = path.split("/").pop();
    return base && base.length > 0 ? base : null;
  } catch {
    return null;
  }
}
