import type { MetadataRoute } from "next";
import { publicCatalogVehicleWhere } from "@/lib/fleet/listing-status";
import { prisma } from "@/lib/prisma";
import { getAllServiceSlugs } from "@/lib/public/services-content";
import { getSiteUrl } from "@/lib/site-url";

const PUBLIC_PATHS = [
  "/",
  "/vehicules",
  "/recherche",
  "/carte",
  "/a-propos",
  "/nos-services",
  "/support",
  "/legal",
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const lastModified = new Date();
  const servicePaths = getAllServiceSlugs().map((slug) => `/nos-services/${slug}`);
  const vehicleEntries = await loadVehicleSitemapEntries(base);

  return [
    ...PUBLIC_PATHS.map((path) => ({
      url: `${base}${path}`,
      lastModified,
      changeFrequency: path === "/" ? ("daily" as const) : ("weekly" as const),
      priority: path === "/" ? 1 : path === "/vehicules" ? 0.9 : 0.7,
    })),
    ...servicePaths.map((path) => ({
      url: `${base}${path}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...vehicleEntries,
  ];
}

async function loadVehicleSitemapEntries(base: string): Promise<MetadataRoute.Sitemap> {
  try {
    const vehicles = await prisma.vehicle.findMany({
      where: publicCatalogVehicleWhere(),
      select: { id: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 500,
    });

    return vehicles.map((vehicle) => ({
      url: `${base}/vehicules/${vehicle.id}`,
      lastModified: vehicle.updatedAt,
      changeFrequency: "weekly",
      priority: 0.75,
    }));
  } catch (error) {
    console.error("[sitemap] véhicules publics indisponibles", error);
    return [];
  }
}
