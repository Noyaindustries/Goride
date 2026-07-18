"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { readCookieConsent, type CookieConsentState } from "@/lib/cookies/consent-storage";

const VISITOR_ID_KEY = "goride_marketplace_visitor_id";

type MarketplaceAnalyticsEventDetail = {
  type: "add_to_cart" | "checkout_start" | "search" | "vehicle_view";
  vehicleId?: string;
  vehicleName?: string;
  searchQuery?: string;
};

function isMarketplacePath(path: string): boolean {
  return (
    path === "/" ||
    path.startsWith("/vehicules") ||
    path.startsWith("/recherche") ||
    path.startsWith("/reservation/panier") ||
    path.startsWith("/reserver") ||
    path.startsWith("/nos-services")
  );
}

function getVisitorId(): string {
  const existing = localStorage.getItem(VISITOR_ID_KEY);
  if (existing) return existing;

  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  localStorage.setItem(VISITOR_ID_KEY, id);
  return id;
}

function currentPath(pathname: string): string {
  return `${pathname}${window.location.search}`;
}

export function MarketplaceAnalyticsTracker() {
  const pathname = usePathname();
  const [consent, setConsent] = useState<CookieConsentState | null>(null);
  const lastPageKey = useRef<string | null>(null);

  useEffect(() => {
    function refreshConsent() {
      setConsent(readCookieConsent());
    }

    refreshConsent();
    window.addEventListener("storage", refreshConsent);
    window.addEventListener("goride-cookie-consent-change", refreshConsent);
    return () => {
      window.removeEventListener("storage", refreshConsent);
      window.removeEventListener("goride-cookie-consent-change", refreshConsent);
    };
  }, []);

  useEffect(() => {
    if (!consent?.analytics || !isMarketplacePath(pathname)) return;
    const path = currentPath(pathname);
    const pageKey = `page_view:${path}`;
    if (lastPageKey.current === pageKey) return;
    lastPageKey.current = pageKey;

    void sendMarketplaceEvent({
      type: "page_view",
      path,
      title: document.title,
      referrer: document.referrer,
    });

    const match = pathname.match(/^\/vehicules\/([^/?#]+)/);
    if (match?.[1]) {
      void sendMarketplaceEvent({
        type: "vehicle_view",
        path,
        title: document.title,
        referrer: document.referrer,
        vehicleId: decodeURIComponent(match[1]),
      });
    }
  }, [consent, pathname]);

  useEffect(() => {
    if (!consent?.analytics) return;

    function onMarketplaceEvent(event: Event) {
      const detail = (event as CustomEvent<MarketplaceAnalyticsEventDetail>).detail;
      if (!detail?.type) return;
      const browserPathname = window.location.pathname;
      if (!isMarketplacePath(browserPathname)) return;
      const path = currentPath(browserPathname);
      void sendMarketplaceEvent({
        ...detail,
        path,
        title: document.title,
        referrer: document.referrer,
      });
    }

    window.addEventListener("goride-marketplace-analytics", onMarketplaceEvent);
    return () => {
      window.removeEventListener("goride-marketplace-analytics", onMarketplaceEvent);
    };
  }, [consent]);

  return null;
}

async function sendMarketplaceEvent(payload: Record<string, unknown>) {
  try {
    await fetch("/api/analytics/marketplace", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-GoRide-Client": "1",
      },
      body: JSON.stringify({
        visitorId: getVisitorId(),
        ...payload,
      }),
      keepalive: true,
    });
  } catch {
    /* Le tracking ne doit jamais bloquer le parcours utilisateur. */
  }
}
