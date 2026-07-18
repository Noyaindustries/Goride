import type { SearchHistory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { TRENDING_CITIES, type SearchSuggestion } from "@/lib/search/types";
import { getUserSearchHistory } from "@/lib/search/history";
import { buildPreferencesFromHistory } from "@/lib/search/preferences";

function historyToSuggestions(rows: SearchHistory[]): SearchSuggestion[] {
  const seen = new Set<string>();
  const out: SearchSuggestion[] = [];

  for (const row of rows) {
    const key = `${row.city}|${row.category}|${row.startDate}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const parts: string[] = [];
    if (row.city) parts.push(row.city);
    if (row.category) parts.push(row.category);
    if (row.startDate && row.endDate) parts.push(`${row.startDate} → ${row.endDate}`);

    out.push({
      type: "recent",
      label: parts.length ? parts.join(" · ") : row.queryText ?? "Recherche récente",
      value: key,
      payload: {
        city: row.city ?? undefined,
        category: (row.category as SearchSuggestion["payload"])?.category,
        start: row.startDate ?? undefined,
        end: row.endDate ?? undefined,
      },
    });
    if (out.length >= 6) break;
  }

  return out;
}

export async function buildSearchSuggestions(userId: string | null): Promise<SearchSuggestion[]> {
  const suggestions: SearchSuggestion[] = [];

  if (userId) {
    const history = await getUserSearchHistory(userId, 8);
    suggestions.push(...historyToSuggestions(history));
    const prefs = buildPreferencesFromHistory(history);
    for (const cat of prefs.preferredCategories) {
      suggestions.push({
        type: "category",
        label: `Vos préférences : ${cat}`,
        value: cat,
        payload: { category: cat },
      });
    }
  }

  const fleetCities = await prisma.vehicle.findMany({
    select: { city: true },
    distinct: ["city"],
    take: 8,
  });

  for (const city of [...new Set([...TRENDING_CITIES, ...fleetCities.map((v) => v.city)])].slice(0, 8)) {
    if (!suggestions.some((s) => s.payload?.city === city)) {
      suggestions.push({
        type: "trend",
        label: city,
        value: city,
        payload: { city },
      });
    }
  }

  return suggestions.slice(0, 12);
}
