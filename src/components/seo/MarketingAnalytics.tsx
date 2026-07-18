"use client";

import Script from "next/script";
import { useEffect, useMemo, useState } from "react";
import { readCookieConsent, type CookieConsentState } from "@/lib/cookies/consent-storage";

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;

export function MarketingAnalytics() {
  const [consent, setConsent] = useState<CookieConsentState | null>(null);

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

  const trackingIds = useMemo(
    () =>
      [
        consent?.analytics ? GA_MEASUREMENT_ID : null,
        consent?.marketing ? GOOGLE_ADS_ID : null,
      ].filter((id): id is string => Boolean(id)),
    [consent],
  );

  if (trackingIds.length === 0) return null;

  const primaryId = trackingIds[0];
  const configScript = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    ${trackingIds.map((id) => `gtag('config', '${id}');`).join("\n")}
  `;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${primaryId}`}
        strategy="afterInteractive"
      />
      <Script id="goride-gtag-config" strategy="afterInteractive">
        {configScript}
      </Script>
    </>
  );
}
