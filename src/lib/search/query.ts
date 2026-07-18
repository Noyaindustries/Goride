import type { FuelType, Transmission } from "@prisma/client";
import type { SmartSearchFilters, SearchSort } from "@/lib/search/types";

const SORTS: SearchSort[] = ["relevance", "price_asc", "price_desc", "seats"];

function numParam(raw: string | null): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

export function parseSmartSearchFilters(
  input: Record<string, string | undefined> | URLSearchParams,
): SmartSearchFilters {
  const get = (key: string): string | null | undefined => {
    if (input instanceof URLSearchParams) return input.get(key) ?? undefined;
    return input[key];
  };

  const sortRaw = get("sort");
  const sort = SORTS.includes(sortRaw as SearchSort) ? (sortRaw as SearchSort) : "relevance";

  return {
    city: get("city")?.trim() || get("agencyId")?.trim() || undefined,
    category: get("category") || undefined,
    start: get("start") || undefined,
    end: get("end") || undefined,
    maxPrice: numParam(get("maxPrice") ?? null),
    minSeats: numParam(get("minSeats") ?? null),
    fuelType: (get("fuelType") as FuelType) || undefined,
    transmission: (get("transmission") as Transmission) || undefined,
    q: get("q")?.trim() || undefined,
    onlyAvailable: get("onlyAvailable") === "1" || get("onlyAvailable") === "true",
    sort,
  };
}

export function filtersToSearchParams(filters: SmartSearchFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.city) params.set("city", filters.city);
  if (filters.category) params.set("category", filters.category);
  if (filters.start) params.set("start", filters.start);
  if (filters.end) params.set("end", filters.end);
  if (filters.maxPrice != null) params.set("maxPrice", String(filters.maxPrice));
  if (filters.minSeats != null) params.set("minSeats", String(filters.minSeats));
  if (filters.fuelType) params.set("fuelType", filters.fuelType);
  if (filters.transmission) params.set("transmission", filters.transmission);
  if (filters.q) params.set("q", filters.q);
  if (filters.onlyAvailable) params.set("onlyAvailable", "1");
  if (filters.sort && filters.sort !== "relevance") params.set("sort", filters.sort);
  return params;
}
