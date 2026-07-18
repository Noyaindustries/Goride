import { filtersToSearchParams } from "@/lib/search/query";
import type { SmartSearchFilters } from "@/lib/search/types";

export type AvailabilityAlertRow = {
  id: string;
  city: string | null;
  category: string | null;
  startDate: string | null;
  endDate: string | null;
  maxPrice: number | null;
  minSeats: number | null;
  status: string;
  notifiedAt: string | null;
  createdAt: string;
};

export const ALERT_STATUS_LABELS: Record<string, string> = {
  active: "Active",
  notified: "Notifiée",
  cancelled: "Annulée",
};

export const CATEGORY_LABELS: Record<string, string> = {
  economique: "Économique",
  compacte: "Berline",
  suv: "SUV / 4x4",
  premium: "Luxe / Premium",
  luxe: "Luxe",
  electrique: "Électrique",
};

export const ALERT_TIPS = [
  {
    icon: "fa-magnifying-glass",
    title: "Depuis la recherche",
    desc: "Affinez ville, dates et budget puis créez une alerte en un clic.",
  },
  {
    icon: "fa-bell",
    title: "Notifications",
    desc: "Activez les alertes push dans Sécurité pour être prévenu immédiatement.",
  },
  {
    icon: "fa-car",
    title: "Match instantané",
    desc: "Si un véhicule correspond déjà, vous êtes notifié sans attendre.",
  },
];

export async function fetchAvailabilityAlerts(): Promise<AvailabilityAlertRow[]> {
  const res = await fetch("/api/search/alerts");
  if (!res.ok) return [];
  const data = (await res.json()) as { alerts?: AvailabilityAlertRow[] };
  return data.alerts ?? [];
}

export async function checkAvailabilityAlerts(): Promise<boolean> {
  const res = await fetch("/api/search/alerts/check", { method: "POST" });
  return res.ok;
}

export async function cancelAvailabilityAlert(id: string): Promise<boolean> {
  const res = await fetch(`/api/search/alerts?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return res.ok;
}

export function alertStats(alerts: AvailabilityAlertRow[]) {
  return {
    total: alerts.length,
    active: alerts.filter((a) => a.status === "active").length,
    notified: alerts.filter((a) => a.status === "notified").length,
    cancelled: alerts.filter((a) => a.status === "cancelled").length,
  };
}

export function alertSearchHref(alert: AvailabilityAlertRow): string {
  const qs = filtersToSearchParams({
    city: alert.city ?? undefined,
    category: (alert.category as SmartSearchFilters["category"]) || undefined,
    start: alert.startDate ?? undefined,
    end: alert.endDate ?? undefined,
    maxPrice: alert.maxPrice ?? undefined,
    minSeats: alert.minSeats ?? undefined,
    onlyAvailable: true,
  }).toString();
  return qs ? `/recherche?${qs}` : "/recherche";
}

export function alertSummaryLine(alert: AvailabilityAlertRow): string {
  const parts = [
    alert.city,
    alert.category ? CATEGORY_LABELS[alert.category] ?? alert.category : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Critères personnalisés";
}

export function alertDatesLine(alert: AvailabilityAlertRow): string {
  const dates =
    alert.startDate && alert.endDate
      ? `${alert.startDate} → ${alert.endDate}`
      : "Dates flexibles";
  const price = alert.maxPrice ? ` · max ${alert.maxPrice.toLocaleString("fr-FR")} FCFA` : "";
  const seats = alert.minSeats ? ` · ${alert.minSeats}+ places` : "";
  return `${dates}${price}${seats}`;
}

export function formatAlertDate(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function alertStatusTone(status: string): string {
  if (status === "active") return "success";
  if (status === "notified") return "warning";
  return "slate";
}
