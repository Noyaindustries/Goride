import { BookingStatus } from "@prisma/client";
import { formatCategory } from "@/lib/format";
import { publicCatalogVehicleWhere } from "@/lib/fleet/listing-status";
import { serializeVehicleListItem } from "@/lib/fleet/serialize";
import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import { prisma } from "@/lib/prisma";

export type HomeBrandGroup = {
  brand: string;
  vehicles: VehicleListItem[];
};

export type HomeCategoryGroup = {
  category: string;
  label: string;
  vehicles: VehicleListItem[];
};

export type PublicHomeVehicleSections = {
  favorites: VehicleListItem[];
  byCategory: HomeCategoryGroup[];
  byBrand: HomeBrandGroup[];
  bestPrice: VehicleListItem[];
};

const SECTION_LIMIT = 8;
const GROUP_LIMIT = 4;

export async function buildPublicHomeVehicleSections(): Promise<PublicHomeVehicleSections> {
  const published = await prisma.vehicle.findMany({
    where: publicCatalogVehicleWhere(),
    orderBy: { pricePerDay: "asc" },
  });

  const featuredById = new Map(published.map((v) => [v.id, v.isFeatured]));
  const vehicles = published.map((v) => serializeVehicleListItem(v));

  if (vehicles.length === 0) {
    return { favorites: [], byCategory: [], byBrand: [], bestPrice: [] };
  }

  const bookingCounts = await prisma.booking.groupBy({
    by: ["vehicleId"],
    where: { status: { in: [BookingStatus.terminee, BookingStatus.en_cours, BookingStatus.confirmee] } },
    _count: { vehicleId: true },
  });
  const countByVehicle = new Map(bookingCounts.map((b) => [b.vehicleId, b._count.vehicleId]));

  const favorites = [...vehicles]
    .sort((a, b) => {
      const aFeat = featuredById.get(a.id) ? 1 : 0;
      const bFeat = featuredById.get(b.id) ? 1 : 0;
      if (bFeat !== aFeat) return bFeat - aFeat;
      return (countByVehicle.get(b.id) ?? 0) - (countByVehicle.get(a.id) ?? 0);
    })
    .slice(0, SECTION_LIMIT);

  const bestPrice = [...vehicles]
    .sort((a, b) => a.pricePerDay - b.pricePerDay)
    .slice(0, SECTION_LIMIT);

  const categoryMap = new Map<string, VehicleListItem[]>();
  for (const v of vehicles) {
    const list = categoryMap.get(v.category) ?? [];
    if (list.length < GROUP_LIMIT) list.push(v);
    categoryMap.set(v.category, list);
  }
  const byCategory: HomeCategoryGroup[] = [...categoryMap.entries()]
    .map(([category, group]) => ({
      category,
      label: formatCategory(category),
      vehicles: group,
    }))
    .sort((a, b) => b.vehicles.length - a.vehicles.length);

  const brandMap = new Map<string, VehicleListItem[]>();
  for (const v of vehicles) {
    const brand = v.brand.trim();
    const list = brandMap.get(brand) ?? [];
    if (list.length < GROUP_LIMIT) list.push(v);
    brandMap.set(brand, list);
  }
  const byBrand: HomeBrandGroup[] = [...brandMap.entries()]
    .map(([brand, group]) => ({ brand, vehicles: group }))
    .sort((a, b) => a.brand.localeCompare(b.brand, "fr"));

  return { favorites, byCategory, byBrand, bestPrice };
}
