import type { FuelType, Transmission } from "@prisma/client";

export type SearchSort = "relevance" | "price_asc" | "price_desc" | "seats";

export type SmartSearchFilters = {
  city?: string;
  category?: string;
  start?: string;
  end?: string;
  maxPrice?: number;
  minSeats?: number;
  fuelType?: FuelType | "";
  transmission?: Transmission | "";
  q?: string;
  onlyAvailable?: boolean;
  sort?: SearchSort;
};

export type SearchPreferences = {
  preferredCategories: string[];
  preferredCities: string[];
  avgMaxPrice: number | null;
};

export type ScoredVehicle = {
  relevanceScore: number;
  matchReasons: string[];
};

export type SearchMeta = {
  total: number;
  filters: SmartSearchFilters;
  dateRange: { start: string; end: string } | null;
  refreshedAt: string;
  aiSummary: string | null;
};

export type SearchSuggestion = {
  type: "city" | "category" | "recent" | "trend";
  label: string;
  value: string;
  payload?: Partial<SmartSearchFilters>;
};

export const TRENDING_CITIES = ["Abidjan", "Dakar", "Casablanca", "Lomé", "Cotonou"];
