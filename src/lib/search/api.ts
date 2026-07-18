import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import type { SearchMeta, SearchSuggestion, SmartSearchFilters } from "@/lib/search/types";
import type { SmartSearchVehicle } from "@/lib/search/engine";

export type SmartSearchResponse = {
  vehicles: (VehicleListItem & { relevanceScore?: number; matchReasons?: string[] })[];
  meta: SearchMeta;
  suggestions?: SearchSuggestion[];
};

export function parseSmartSearchResponse(data: unknown): SmartSearchResponse {
  const d = data as SmartSearchResponse;
  return {
    vehicles: d.vehicles ?? [],
    meta: d.meta ?? {
      total: 0,
      filters: {},
      dateRange: null,
      refreshedAt: new Date().toISOString(),
      aiSummary: null,
    },
    suggestions: d.suggestions,
  };
}

export function smartVehicleToListItem(v: SmartSearchVehicle): VehicleListItem & {
  relevanceScore: number;
  matchReasons: string[];
} {
  return v;
}

export async function fetchSmartSearch(filters: SmartSearchFilters): Promise<SmartSearchResponse> {
  const res = await fetch("/api/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(filters),
  });
  if (!res.ok) throw new Error("Recherche indisponible");
  return parseSmartSearchResponse(await res.json());
}
