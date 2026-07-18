import { BookingStatus, VehicleStatus } from "@prisma/client";
import { formatCategory } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getCategoryImageUrl, getCityImageUrl } from "@/lib/public/home-images";
import { resolveVehicleImageUrl } from "@/lib/vehicle-images";

export type PublicHomeDestination = {
  city: string;
  agencyCount: number;
  vehicleCount: number;
  availableCount: number;
  fromPrice: number | null;
  imageUrl: string;
};

export type PublicHomeCategory = {
  category: string;
  label: string;
  count: number;
  availableCount: number;
  fromPrice: number | null;
  imageUrl: string;
};

export type PublicHomeData = {
  stats: {
    vehicles: number;
    fleetTotal: number;
    cities: number;
    satisfaction: number;
    support: string;
    availableNow: number;
    activeRentals: number;
    avgPricePerDay: number | null;
    completedTrips: number;
  };
  destinations: PublicHomeDestination[];
  categories: PublicHomeCategory[];
};

export async function buildPublicHomeData(): Promise<PublicHomeData> {
  const [vehicles, completedBookings, activeRentals] = await Promise.all([
    prisma.vehicle.findMany({
      select: {
        city: true,
        category: true,
        pricePerDay: true,
        status: true,
        brand: true,
        model: true,
        imageUrl: true,
      },
    }),
    prisma.booking.count({ where: { status: BookingStatus.terminee } }),
    prisma.booking.count({
      where: { status: { in: [BookingStatus.en_cours, BookingStatus.confirmee] } },
    }),
  ]);

  const disponible = vehicles.filter((v) => v.status === VehicleStatus.disponible);
  const cities = [...new Set(vehicles.map((v) => v.city))];
  const satisfaction =
    completedBookings > 0 ? Math.min(99, 90 + Math.min(completedBookings, 9)) : 98;

  const avgPrice =
    disponible.length > 0
      ? Math.round(
          disponible.reduce((s, v) => s + v.pricePerDay, 0) / disponible.length,
        )
      : null;

  const cityMap = new Map<
    string,
    PublicHomeDestination & { _coverVehicle?: (typeof vehicles)[number] | null }
  >();
  for (const city of cities) {
    const cityVehicles = vehicles.filter((v) => v.city === city);
    const available = cityVehicles.filter((v) => v.status === VehicleStatus.disponible);
    const prices = available.map((v) => v.pricePerDay);
    const fromPrice = prices.length > 0 ? Math.min(...prices) : null;
    const coverCandidate = available[0] ?? cityVehicles[0] ?? null;

    cityMap.set(city, {
      city,
      agencyCount: 1,
      vehicleCount: cityVehicles.length,
      availableCount: available.length,
      fromPrice,
      imageUrl: getCityImageUrl(city),
      _coverVehicle: coverCandidate,
    });
  }

  for (const dest of cityMap.values()) {
    const v = dest._coverVehicle;
    if (v) {
      dest.imageUrl = getCityImageUrl(
        dest.city,
        resolveVehicleImageUrl(v.brand, v.model, v.category, v.imageUrl),
      );
    }
    delete dest._coverVehicle;
  }

  const categoryMap = new Map<string, { count: number; available: number; prices: number[] }>();
  for (const v of vehicles) {
    const entry = categoryMap.get(v.category) ?? { count: 0, available: 0, prices: [] };
    entry.count += 1;
    if (v.status === VehicleStatus.disponible) {
      entry.available += 1;
      entry.prices.push(v.pricePerDay);
    }
    categoryMap.set(v.category, entry);
  }

  const categories: PublicHomeCategory[] = [...categoryMap.entries()]
    .map(([category, data]) => {
      const sample = disponible.find((v) => v.category === category);
      const vehicleImage = sample
        ? resolveVehicleImageUrl(
            sample.brand,
            sample.model,
            sample.category,
            sample.imageUrl,
          )
        : null;
      return {
        category,
        label: formatCategory(category),
        count: data.count,
        availableCount: data.available,
        fromPrice: data.prices.length > 0 ? Math.min(...data.prices) : null,
        imageUrl: getCategoryImageUrl(category, vehicleImage),
      };
    })
    .sort((a, b) => b.availableCount - a.availableCount);

  return {
    stats: {
      vehicles: disponible.length,
      fleetTotal: vehicles.length,
      cities: cities.length,
      satisfaction,
      support: "24/7",
      availableNow: disponible.length,
      activeRentals,
      avgPricePerDay: avgPrice,
      completedTrips: completedBookings,
    },
    destinations: [...cityMap.values()].sort((a, b) => b.availableCount - a.availableCount),
    categories,
  };
}
