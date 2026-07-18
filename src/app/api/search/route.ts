import { NextRequest, NextResponse } from "next/server";
import { prismaErrorResponse } from "@/lib/api-handler";
import { getSessionUserId } from "@/lib/session";
import { runSmartSearch } from "@/lib/search/engine";
import { recordSearchHistory } from "@/lib/search/history";
import { parseSmartSearchFilters } from "@/lib/search/query";
import { buildPreferencesFromHistory } from "@/lib/search/preferences";
import { getUserSearchHistory } from "@/lib/search/history";
import { buildSearchSuggestions } from "@/lib/search/suggestions";
import { checkAndNotifyAlerts } from "@/lib/search/alerts";
import type { SmartSearchFilters } from "@/lib/search/types";

async function executeSearch(filters: SmartSearchFilters, userId: string | null) {
  let prefs = { preferredCategories: [] as string[], preferredCities: [] as string[], avgMaxPrice: null as number | null };
  if (userId) {
    const history = await getUserSearchHistory(userId, 20);
    prefs = buildPreferencesFromHistory(history);
  }

  const { vehicles, meta } = await runSmartSearch(filters, prefs);
  const suggestions = await buildSearchSuggestions(userId);

  if (userId) {
    void recordSearchHistory({ userId, filters, resultCount: meta.total });
    void checkAndNotifyAlerts(userId).catch(() => undefined);
  }

  return {
    vehicles,
    meta: {
      total: meta.total,
      filters,
      dateRange:
        filters.start && filters.end
          ? { start: filters.start, end: filters.end }
          : null,
      refreshedAt: new Date().toISOString(),
      aiSummary: meta.aiSummary,
    },
    suggestions,
  };
}

export async function GET(request: NextRequest) {
  try {
    const filters = parseSmartSearchFilters(request.nextUrl.searchParams);
    const userId = await getSessionUserId();
    const payload = await executeSearch(filters, userId);
    return NextResponse.json(payload);
  } catch (error) {
    return prismaErrorResponse(error, "api/search GET");
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const filters = parseSmartSearchFilters(
      Object.fromEntries(
        Object.entries(body).map(([k, v]) => [k, v == null ? undefined : String(v)]),
      ),
    );
    if (body.onlyAvailable === true) filters.onlyAvailable = true;
    if (typeof body.maxPrice === "number") filters.maxPrice = body.maxPrice;
    if (typeof body.minSeats === "number") filters.minSeats = body.minSeats;

    const userId = await getSessionUserId();
    const sessionKey = request.headers.get("x-search-session") ?? undefined;
    const payload = await executeSearch(filters, userId);

    if (!userId && sessionKey) {
      void recordSearchHistory({ sessionKey, filters, resultCount: payload.meta.total });
    }

    return NextResponse.json(payload);
  } catch (error) {
    return prismaErrorResponse(error, "api/search POST");
  }
}
