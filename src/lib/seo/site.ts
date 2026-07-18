import type { Metadata } from "next";
import { DEFAULT_APP_NAME } from "@/lib/public/brand";
import { getSiteUrl } from "@/lib/site-url";

export const SITE_NAME = DEFAULT_APP_NAME;
export const SITE_LOCALE = "fr_FR";
export const SITE_DESCRIPTION =
  "Location de voiture en Côte d'Ivoire avec réservation en ligne, paiement sécurisé, flotte vérifiée et assistance 24h/24.";
export const DEFAULT_OG_IMAGE = "/vehicles/suv.jpg";

export function absoluteUrl(pathOrUrl: string, base = getSiteUrl()): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const path = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${path}`;
}

export function buildSeoMetadata(input: {
  title: string;
  description: string;
  path: string;
  image?: string;
  noIndex?: boolean;
}): Metadata {
  const url = absoluteUrl(input.path);
  const imageUrl = absoluteUrl(input.image ?? DEFAULT_OG_IMAGE);

  return {
    title: input.title,
    description: input.description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "website",
      locale: SITE_LOCALE,
      siteName: SITE_NAME,
      title: input.title,
      description: input.description,
      url,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: input.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [imageUrl],
    },
    robots: input.noIndex
      ? {
          index: false,
          follow: false,
        }
      : {
          index: true,
          follow: true,
        },
  };
}
