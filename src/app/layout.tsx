import type { Metadata, Viewport } from "next";
import { MarketplaceAnalyticsTracker } from "@/components/analytics/MarketplaceAnalyticsTracker";
import { ConditionalHeader } from "@/components/layout/ConditionalHeader";
import { ConditionalSupportWidget } from "@/components/layout/ConditionalSupportWidget";
import { ConditionalLegalStrip } from "@/components/layout/ConditionalLegalStrip";
import { CookieConsentBanner } from "@/components/layout/CookieConsentBanner";
import { AppProvider } from "@/components/providers/AppProvider";
import { MarketingAnalytics } from "@/components/seo/MarketingAnalytics";
import { DEFAULT_APP_NAME } from "@/lib/public/brand";
import { getPublicBranding } from "@/lib/public/branding";
import type { PublicBranding } from "@/lib/public/branding";
import { DEFAULT_PUBLIC_FOOTER } from "@/lib/public/footer";
import { MARKETING_LIGHT_CLASS } from "@/lib/marketing-theme";
import { absoluteUrl, DEFAULT_OG_IMAGE, SITE_DESCRIPTION } from "@/lib/seo/site";
import { faviconMimeFromUrl } from "@/lib/public/favicon";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  let branding: Awaited<ReturnType<typeof getPublicBranding>>;
  try {
    branding = await getPublicBranding();
  } catch {
    branding = {
      appName: DEFAULT_APP_NAME,
      logoAccentText: "Ride",
      logoUrl: null,
      faviconUrl: null,
      footer: DEFAULT_PUBLIC_FOOTER,
    };
  }
  const appName = branding.appName;
  const iconUrl = branding.faviconUrl ?? "/goride-icon.svg";
  const siteUrl = getSiteUrl();
  const title = `${appName} — Location de voiture`;
  const iconType = faviconMimeFromUrl(iconUrl);
  const iconIsRaster = iconType !== "image/svg+xml";

  return {
    title: {
      default: title,
      template: `%s — ${appName}`,
    },
    description: SITE_DESCRIPTION,
    metadataBase: new URL(siteUrl),
    applicationName: appName,
    keywords: [
      "location voiture Côte d'Ivoire",
      "location voiture Abidjan",
      "réservation véhicule en ligne",
      "chauffeur premium Abidjan",
      "GoRide",
    ],
    alternates: {
      canonical: siteUrl,
    },
    openGraph: {
      type: "website",
      locale: "fr_FR",
      siteName: appName,
      title,
      description: SITE_DESCRIPTION,
      url: siteUrl,
      images: [
        {
          url: absoluteUrl(DEFAULT_OG_IMAGE, siteUrl),
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: SITE_DESCRIPTION,
      images: [absoluteUrl(DEFAULT_OG_IMAGE, siteUrl)],
    },
    robots: {
      index: true,
      follow: true,
    },
    appleWebApp: {
      capable: true,
      title: appName,
      statusBarStyle: "default",
    },
    icons: {
      icon: [
        {
          url: "/favicon.ico",
          type: "image/png",
          sizes: "32x32",
        },
        {
          url: iconUrl,
          type: iconType,
          ...(iconIsRaster ? { sizes: "32x32" } : {}),
        },
      ],
      shortcut: "/favicon.ico",
      apple: [
        {
          url: iconUrl,
          type: iconType,
          sizes: iconIsRaster ? "180x180" : "any",
        },
      ],
    },
    manifest: "/manifest.webmanifest",
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let initialBranding: PublicBranding | undefined;
  try {
    initialBranding = await getPublicBranding();
  } catch {
    initialBranding = undefined;
  }

  return (
    <html lang="fr" className="h-full antialiased">
      <body className={`min-h-full flex flex-col ${MARKETING_LIGHT_CLASS}`}>
        <AppProvider initialBranding={initialBranding}>
          <MarketingAnalytics />
          <MarketplaceAnalyticsTracker />
          <ConditionalHeader />
          <main className="min-w-0 flex-1">{children}</main>
          <ConditionalLegalStrip />
          <CookieConsentBanner />
          <ConditionalSupportWidget />
        </AppProvider>
      </body>
    </html>
  );
}
