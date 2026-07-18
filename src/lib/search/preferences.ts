import type { SearchHistory } from "@prisma/client";
import type { SearchPreferences } from "@/lib/search/types";

export function buildPreferencesFromHistory(rows: SearchHistory[]): SearchPreferences {
  const categories = new Map<string, number>();
  const cities = new Map<string, number>();
  const prices: number[] = [];

  for (const row of rows) {
    if (row.category) categories.set(row.category, (categories.get(row.category) ?? 0) + 1);
    if (row.city) cities.set(row.city, (cities.get(row.city) ?? 0) + 1);
    const filters = row.filters as { maxPrice?: number } | null;
    if (filters?.maxPrice) prices.push(filters.maxPrice);
  }

  const top = (map: Map<string, number>, n: number) =>
    [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([k]) => k);

  return {
    preferredCategories: top(categories, 3),
    preferredCities: top(cities, 3),
    avgMaxPrice: prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null,
  };
}
