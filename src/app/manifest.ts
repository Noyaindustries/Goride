import type { MetadataRoute } from "next";
import { DEFAULT_APP_NAME } from "@/lib/public/brand";
import { getPublicBranding } from "@/lib/public/branding";

function iconType(url: string): string {
  const path = url.split("?")[0]?.toLowerCase() ?? "";
  if (path.endsWith(".svg")) return "image/svg+xml";
  if (path.endsWith(".png")) return "image/png";
  if (path.endsWith(".webp")) return "image/webp";
  if (path.endsWith(".ico")) return "image/x-icon";
  return "image/png";
}

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  let appName = DEFAULT_APP_NAME;

  try {
    const branding = await getPublicBranding();
    appName = branding.appName;
  } catch {
    /* défaut */
  }

  const iconSrc = "/favicon.ico";
  const type = iconType(iconSrc);
  const isRaster = type !== "image/svg+xml";

  return {
    name: `${appName} — Location de voiture`,
    short_name: appName,
    description:
      "Réservez votre véhicule en ligne. Paiement sécurisé, prise en main digitale et assistance 24h/24.",
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#064e3b",
    lang: "fr",
    orientation: "portrait-primary",
    categories: ["travel", "business"],
    icons: [
      {
        src: iconSrc,
        sizes: isRaster ? "32x32" : "any",
        type,
        purpose: "any",
      },
      {
        src: iconSrc,
        sizes: isRaster ? "32x32" : "192x192",
        type,
        purpose: "maskable",
      },
    ],
  };
}
