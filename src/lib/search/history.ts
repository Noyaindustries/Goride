import type { SmartSearchFilters } from "@/lib/search/types";
import { prisma } from "@/lib/prisma";

export async function recordSearchHistory(params: {
  userId?: string | null;
  sessionKey?: string | null;
  filters: SmartSearchFilters;
  resultCount: number;
}) {
  const { userId, sessionKey, filters, resultCount } = params;
  if (!userId && !sessionKey) return;

  await prisma.searchHistory.create({
    data: {
      userId: userId ?? undefined,
      sessionKey: sessionKey ?? undefined,
      city: filters.city,
      category: filters.category || undefined,
      startDate: filters.start,
      endDate: filters.end,
      queryText: filters.q,
      filters: {
        maxPrice: filters.maxPrice,
        minSeats: filters.minSeats,
        fuelType: filters.fuelType,
        transmission: filters.transmission,
        sort: filters.sort,
      },
      resultCount,
    },
  });

  if (userId) {
    const old = await prisma.searchHistory.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip: 50,
      select: { id: true },
    });
    if (old.length) {
      await prisma.searchHistory.deleteMany({ where: { id: { in: old.map((r) => r.id) } } });
    }
  }
}

export async function getUserSearchHistory(userId: string, limit = 12) {
  return prisma.searchHistory.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
