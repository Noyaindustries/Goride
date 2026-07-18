"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { PublicBranding } from "@/lib/public/branding";
import { splitAppName } from "@/lib/public/branding";
import { DEFAULT_PUBLIC_FOOTER } from "@/lib/public/footer";
import { DEFAULT_APP_NAME, DEFAULT_LOGO_ACCENT } from "@/lib/public/brand";
import { faviconHrefWithCacheBust, faviconMimeFromUrl } from "@/lib/public/favicon";

const DEFAULT_BRANDING: PublicBranding = {
  appName: DEFAULT_APP_NAME,
  logoAccentText: DEFAULT_LOGO_ACCENT,
  logoUrl: null,
  faviconUrl: null,
  footer: DEFAULT_PUBLIC_FOOTER,
};

type BrandingContextValue = PublicBranding & {
  logoPrimary: string;
  logoAccent: string;
  loaded: boolean;
};

const BrandingContext = createContext<BrandingContextValue>({
  ...DEFAULT_BRANDING,
  logoPrimary: "Go",
  logoAccent: "Ride",
  loaded: false,
});

export function BrandingProvider({
  children,
  initialBranding,
}: {
  children: ReactNode;
  initialBranding?: PublicBranding;
}) {
  const [branding, setBranding] = useState<PublicBranding>(initialBranding ?? DEFAULT_BRANDING);
  const [loaded, setLoaded] = useState(Boolean(initialBranding));

  const loadBranding = useCallback(() => {
    void fetch(`/api/public/branding?_=${Date.now()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: PublicBranding | null) => {
        if (data?.appName) {
          setBranding({
            ...DEFAULT_BRANDING,
            ...data,
            footer: data.footer ?? DEFAULT_PUBLIC_FOOTER,
          });
        }
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    loadBranding();
    const onUpdate = () => loadBranding();
    window.addEventListener("goride-branding-updated", onUpdate);
    return () => window.removeEventListener("goride-branding-updated", onUpdate);
  }, [loadBranding]);

  useEffect(() => {
    const busted = `/favicon.ico?v=${Date.now()}`;
    const appleHref = branding.faviconUrl ?? "/goride-icon.svg";
    const appleMime = faviconMimeFromUrl(appleHref);
    const appleBusted = faviconHrefWithCacheBust(appleHref);

    for (const [rel, href, mime, sizes] of [
      ["icon", busted, "image/png", "32x32"],
      ["shortcut icon", busted, "image/png", "32x32"],
      ["apple-touch-icon", appleBusted, appleMime, "180x180"],
    ] as const) {
      const selector = `link[rel="${rel}"][data-goride-branding]`;
      let link = document.querySelector<HTMLLinkElement>(selector);
      if (!link) {
        link = document.createElement("link");
        link.rel = rel;
        link.dataset.gorideBranding = "true";
        document.head.appendChild(link);
      }
      link.type = mime;
      link.sizes = sizes;
      link.href = href;
    }

    document
      .querySelectorAll<HTMLLinkElement>('link[rel="icon"]:not([data-goride-branding])')
      .forEach((el) => el.remove());
  }, [branding.faviconUrl]);

  const value = useMemo(() => {
    const { primary, accent } = splitAppName(
      branding.appName,
      branding.logoAccentText ?? "Ride",
    );
    return {
      ...branding,
      logoPrimary: primary,
      logoAccent: accent,
      loaded,
    };
  }, [branding, loaded]);

  return <BrandingContext.Provider value={value}>{children}</BrandingContext.Provider>;
}

export function useBranding() {
  return useContext(BrandingContext);
}
