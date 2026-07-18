import type { AvailabilityAlert } from "@prisma/client";
import { isPushConfigured, sendPushToUser } from "@/lib/security/web-push";
import { filtersToSearchParams } from "@/lib/search/query";
import type { SmartSearchFilters } from "@/lib/search/types";

export function alertToSearchFilters(alert: AvailabilityAlert): SmartSearchFilters {
  return {
    city: alert.city ?? undefined,
    category: (alert.category as SmartSearchFilters["category"]) || undefined,
    start: alert.startDate ?? undefined,
    end: alert.endDate ?? undefined,
    maxPrice: alert.maxPrice ?? undefined,
    minSeats: alert.minSeats ?? undefined,
    fuelType: (alert.fuelType as SmartSearchFilters["fuelType"]) || undefined,
    transmission: (alert.transmission as SmartSearchFilters["transmission"]) || undefined,
    onlyAvailable: true,
  };
}

export function buildAlertSearchUrl(alert: AvailabilityAlert): string {
  const qs = filtersToSearchParams(alertToSearchFilters(alert)).toString();
  return qs ? `/recherche?${qs}` : "/recherche";
}

export async function pushAvailabilityAlertMatch(
  userId: string,
  alert: AvailabilityAlert,
  matchCount: number,
): Promise<{ sent: number; failed: number }> {
  if (!isPushConfigured() || matchCount < 1) {
    return { sent: 0, failed: 0 };
  }

  const city = alert.city ? ` à ${alert.city}` : "";
  const dates =
    alert.startDate && alert.endDate
      ? ` (${alert.startDate} → ${alert.endDate})`
      : "";

  return sendPushToUser(userId, {
    title: "Véhicule disponible — GoRide",
    body: `${matchCount} véhicule${matchCount > 1 ? "s" : ""} correspond${matchCount > 1 ? "ent" : ""} à votre alerte${city}${dates}.`,
    url: buildAlertSearchUrl(alert),
    tag: `goride-availability-${alert.id}`,
    severity: "info",
  });
}
