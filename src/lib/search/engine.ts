import type { Vehicle } from "@prisma/client";
import { VehicleStatus } from "@prisma/client";
import { publicCatalogVehicleWhere } from "@/lib/fleet/listing-status";
import {
  getOverlappingVehicleIds,
  isVehicleFleetAvailable,
  parseFleetDateRange,
} from "@/lib/fleet/availability";
import { formatCategory } from "@/lib/format";
import { serializeVehicleListItem } from "@/lib/fleet/serialize";
import { prisma } from "@/lib/prisma";
import { matchCategoryFromQuery } from "@/lib/search/catalog-facets";
import type { SearchPreferences, ScoredVehicle, SmartSearchFilters } from "@/lib/search/types";

export type SmartSearchVehicle = ReturnType<typeof serializeVehicleListItem> & ScoredVehicle;

function textMatch(vehicle: Vehicle, q: string): boolean {
  const needle = q.toLowerCase().trim();
  if (!needle) return true;

  const hay = [
    vehicle.brand,
    vehicle.model,
    `${vehicle.brand} ${vehicle.model}`,
    vehicle.category,
    formatCategory(vehicle.category),
    vehicle.city,
    ...(vehicle.features ?? []),
  ]
    .join(" ")
    .toLowerCase();

  if (hay.includes(needle)) return true;

  const matchedCategory = matchCategoryFromQuery(q);
  return matchedCategory != null && vehicle.category === matchedCategory;
}

function scoreVehicle(
  vehicle: Vehicle,
  filters: SmartSearchFilters,
  prefs: SearchPreferences,
  availableForDates: boolean,
): ScoredVehicle {
  let score = 50;
  const reasons: string[] = [];

  if (availableForDates) {
    score += 30;
    reasons.push("Disponible sur vos dates");
  } else if (filters.start && filters.end) {
    score -= 40;
  }

  if (filters.category && vehicle.category === filters.category) {
    score += 18;
    reasons.push("Catégorie demandée");
  } else if (prefs.preferredCategories.includes(vehicle.category)) {
    score += 12;
    reasons.push("Selon vos recherches passées");
  }

  if (filters.city && vehicle.city.toLowerCase() === filters.city.toLowerCase()) {
    score += 15;
    reasons.push("Ville correspondante");
  } else if (prefs.preferredCities.some((c) => c.toLowerCase() === vehicle.city.toLowerCase())) {
    score += 8;
  }

  if (filters.maxPrice != null && vehicle.pricePerDay <= filters.maxPrice) {
    score += 10;
    reasons.push("Dans votre budget");
  } else if (prefs.avgMaxPrice != null && vehicle.pricePerDay <= prefs.avgMaxPrice) {
    score += 5;
  }

  if (filters.minSeats != null && vehicle.seats >= filters.minSeats) {
    score += 8;
    reasons.push(`${vehicle.seats} places`);
  }

  if (filters.fuelType && vehicle.fuelType === filters.fuelType) score += 6;
  if (filters.transmission && vehicle.transmission === filters.transmission) score += 6;

  if (filters.q && textMatch(vehicle, filters.q)) {
    score += 14;
    reasons.push("Correspond à votre recherche");
  }

  if (vehicle.fuelType === "electrique") score += 4;
  if (vehicle.year >= new Date().getFullYear()) score += 3;

  return { relevanceScore: Math.min(100, Math.max(0, Math.round(score))), matchReasons: reasons.slice(0, 3) };
}

function buildAiSummary(
  filters: SmartSearchFilters,
  total: number,
  top: SmartSearchVehicle[],
): string | null {
  if (total === 0) {
    const city = filters.city ? ` à ${filters.city}` : "";
    return `Aucun véhicule disponible${city} pour ces critères. Élargissez les dates ou retirez des filtres.`;
  }
  const city = filters.city ? ` à ${filters.city}` : "";
  const dates =
    filters.start && filters.end ? ` du ${filters.start} au ${filters.end}` : "";
  const best = top[0];
  const hint = best
    ? ` Meilleure correspondance : ${best.brand} ${best.model} (${best.relevanceScore} %).`
    : "";
  return `${total} option${total > 1 ? "s" : ""} trouvée${total > 1 ? "s" : ""}${city}${dates}.${hint}`;
}

export async function runSmartSearch(
  filters: SmartSearchFilters,
  prefs: SearchPreferences = {
    preferredCategories: [],
    preferredCities: [],
    avgMaxPrice: null,
  },
): Promise<{ vehicles: SmartSearchVehicle[]; meta: { total: number; aiSummary: string | null } }> {
  const dateRange = parseFleetDateRange(filters.start ?? null, filters.end ?? null);
  const onlyAvailable = filters.onlyAvailable ?? Boolean(dateRange);

  const vehicles = await prisma.vehicle.findMany({
    where: publicCatalogVehicleWhere(
      {
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.maxPrice != null ? { pricePerDay: { lte: filters.maxPrice } } : {}),
        ...(filters.minSeats != null ? { seats: { gte: filters.minSeats } } : {}),
        ...(filters.fuelType ? { fuelType: filters.fuelType } : {}),
        ...(filters.transmission ? { transmission: filters.transmission } : {}),
        ...(filters.city ? { city: filters.city } : {}),
      },
      { requireDisponible: onlyAvailable || !dateRange },
    ),
  });

  let overlap = new Set<string>();
  if (dateRange) {
    overlap = await getOverlappingVehicleIds(
      vehicles.map((v) => v.id),
      dateRange.start,
      dateRange.end,
    );
  }

  const scored: SmartSearchVehicle[] = vehicles
    .filter((v) => !filters.q || textMatch(v, filters.q))
    .map((v) => {
      const availableForDates = dateRange
        ? isVehicleFleetAvailable(v, overlap.has(v.id))
        : v.status === VehicleStatus.disponible;
      const base = serializeVehicleListItem(v, { availableForDates });
      const scoring = scoreVehicle(v, filters, prefs, availableForDates);
      return { ...base, ...scoring };
    })
    .filter((v) => (onlyAvailable && dateRange ? v.availableForDates : true));

  const sort = filters.sort ?? "relevance";
  scored.sort((a, b) => {
    if (sort === "price_asc") return a.pricePerDay - b.pricePerDay;
    if (sort === "price_desc") return b.pricePerDay - a.pricePerDay;
    if (sort === "seats") return b.seats - a.seats;
    return b.relevanceScore - a.relevanceScore;
  });

  const aiSummary = buildAiSummary(filters, scored.length, scored);

  return { vehicles: scored, meta: { total: scored.length, aiSummary } };
}
