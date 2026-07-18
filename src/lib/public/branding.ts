import { getPlatformConfig } from "@/lib/admin/platform-config";
import { getPublicFooter } from "@/lib/public/footer";
import { DEFAULT_APP_NAME, DEFAULT_LOGO_ACCENT } from "@/lib/public/brand";
import type { PublicFooter } from "@/lib/public/footer";

export type PublicBranding = {
  appName: string;
  logoAccentText: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  footer: PublicFooter;
};

export function splitAppName(appName: string, accentFallback: string): {
  primary: string;
  accent: string;
} {
  const accent = accentFallback.trim() || "Ride";
  if (appName.toLowerCase().endsWith(accent.toLowerCase()) && appName.length > accent.length) {
    return {
      primary: appName.slice(0, appName.length - accent.length),
      accent,
    };
  }
  return { primary: appName, accent: "" };
}

export async function getPublicBranding(): Promise<PublicBranding> {
  const [cfg, footer] = await Promise.all([getPlatformConfig(), getPublicFooter()]);
  return {
    appName: cfg.appName?.trim() || DEFAULT_APP_NAME,
    logoAccentText: cfg.logoAccentText?.trim() || DEFAULT_LOGO_ACCENT,
    logoUrl: cfg.logoUrl?.trim() || null,
    faviconUrl: cfg.faviconUrl?.trim() || null,
    footer,
  };
}
