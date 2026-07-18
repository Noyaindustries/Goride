/** Hôte réseau local (Google n'accepte pas ces IP comme redirect_uri OAuth). */
export function isPrivateNetworkHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host || host === "localhost") return false;
  if (host === "127.0.0.1" || host.startsWith("127.")) return false;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  return false;
}

/** URL de retour Expo web (http://IP:8081/…) après OAuth serveur. */
export function safeMobileWebReturnUrl(candidate: string | null | undefined): string | null {
  if (!candidate?.trim()) return null;

  try {
    const url = new URL(candidate.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!isPrivateNetworkHostname(url.hostname) && url.hostname !== "localhost" && !url.hostname.startsWith("127.")) {
      return null;
    }
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Deep link de l'app native (goride://oauth/google) après OAuth serveur. */
export function safeMobileAppReturnUrl(candidate: string | null | undefined): string | null {
  if (!candidate?.trim()) return null;

  try {
    const url = new URL(candidate.trim());
    if (url.protocol !== "goride:") return null;
    if (url.username || url.password) return null;
    const path = `${url.host}${url.pathname}`.replace(/\/+$/, "");
    if (path !== "oauth/google") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isMobileWebReturnUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const port = parsed.port || (parsed.protocol === "https:" ? "443" : "80");
    return port === "8081" || port === "19006";
  } catch {
    return false;
  }
}
