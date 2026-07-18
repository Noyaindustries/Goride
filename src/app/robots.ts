import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api/",
        "/compte",
        "/chauffeur",
        "/hote",
        "/reservation/",
        "/reserver",
        "/reservations",
        "/checkin/",
        "/sign-in",
        "/sign-up",
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
