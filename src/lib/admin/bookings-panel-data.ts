import type { AdminBookingRow } from "@/components/admin/admin-types";
import type { AdminPeriod } from "@/lib/admin-period";
import { periodStart } from "@/lib/admin-period";

export type BookingStatusFilter =
  | "all"
  | "needs_validation"
  | "en_attente"
  | "confirmee"
  | "en_cours"
  | "terminee"
  | "annulee";

export type BookingSortKey = "createdAt" | "startDate" | "totalPrice" | "customer";

const STATUS_ORDER: BookingStatusFilter[] = [
  "all",
  "needs_validation",
  "en_attente",
  "confirmee",
  "en_cours",
  "terminee",
  "annulee",
];

export function filterBookingsByPeriod(
  bookings: AdminBookingRow[],
  period: AdminPeriod,
): AdminBookingRow[] {
  const since = periodStart(period).getTime();
  return bookings.filter((b) => new Date(b.createdAt).getTime() >= since);
}

export function countByStatusFilter(
  bookings: AdminBookingRow[],
): Record<BookingStatusFilter, number> {
  return {
    all: bookings.length,
    needs_validation: bookings.filter((b) => b.needsAdminValidation).length,
    en_attente: bookings.filter((b) => b.status === "en_attente" && !b.needsAdminValidation).length,
    confirmee: bookings.filter((b) => b.status === "confirmee").length,
    en_cours: bookings.filter((b) => b.status === "en_cours").length,
    terminee: bookings.filter((b) => b.status === "terminee").length,
    annulee: bookings.filter((b) => b.status === "annulee").length,
  };
}

export function filterBookingsList(
  bookings: AdminBookingRow[],
  options: {
    search: string;
    statusFilter: BookingStatusFilter;
    sort: BookingSortKey;
    sortDesc: boolean;
  },
): AdminBookingRow[] {
  const q = options.search.trim().toLowerCase();
  let rows = bookings.filter((b) => {
    if (options.statusFilter === "needs_validation" && !b.needsAdminValidation) return false;
    if (
      options.statusFilter !== "all" &&
      options.statusFilter !== "needs_validation" &&
      b.status !== options.statusFilter
    ) {
      return false;
    }
    if (!q) return true;
    return (
      b.customerName.toLowerCase().includes(q) ||
      b.customerEmail.toLowerCase().includes(q) ||
      b.vehicleLabel.toLowerCase().includes(q) ||
      b.agencyCity.toLowerCase().includes(q) ||
      (b.promoCode?.toLowerCase().includes(q) ?? false)
    );
  });

  const dir = options.sortDesc ? -1 : 1;
  rows = [...rows].sort((a, b) => {
    if (options.sort === "customer") {
      return a.customerName.localeCompare(b.customerName, "fr") * dir;
    }
    if (options.sort === "totalPrice") {
      return (a.totalPrice - b.totalPrice) * dir;
    }
    const field = options.sort === "startDate" ? "startDate" : "createdAt";
    return (new Date(a[field]).getTime() - new Date(b[field]).getTime()) * dir;
  });

  return rows;
}

export function getUpcomingPickups(
  bookings: AdminBookingRow[],
  withinDays = 7,
): AdminBookingRow[] {
  const now = Date.now();
  const limit = now + withinDays * 86_400_000;
  return bookings
    .filter((b) => {
      if (b.status !== "confirmee" && b.status !== "en_attente") return false;
      const start = new Date(b.startDate).getTime();
      return start >= now && start <= limit;
    })
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
    .slice(0, 8);
}

export function getActiveRentals(bookings: AdminBookingRow[]): AdminBookingRow[] {
  const now = Date.now();
  return bookings
    .filter((b) => b.status === "en_cours")
    .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime())
    .slice(0, 8);
}

export function buildBookingsTrend(
  bookings: AdminBookingRow[],
  period: AdminPeriod,
): { labels: string[]; created: number[]; confirmed: number[] } {
  const scoped = filterBookingsByPeriod(bookings, period);
  const dayCount = period === "today" ? 1 : period === "week" ? 7 : 30;
  const now = new Date();
  const labels: string[] = [];
  const created = new Map<string, number>();
  const confirmed = new Map<string, number>();

  for (let i = dayCount - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const key = d.toISOString().slice(0, 10);
    labels.push(
      dayCount <= 7
        ? d.toLocaleDateString("fr-FR", { weekday: "short" })
        : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
    );
    created.set(key, 0);
    confirmed.set(key, 0);
  }

  for (const b of scoped) {
    const key = new Date(b.createdAt).toISOString().slice(0, 10);
    if (created.has(key)) created.set(key, (created.get(key) ?? 0) + 1);
    if (b.status === "confirmee" || b.status === "en_cours" || b.status === "terminee") {
      const startKey = new Date(b.startDate).toISOString().slice(0, 10);
      if (confirmed.has(startKey)) {
        confirmed.set(startKey, (confirmed.get(startKey) ?? 0) + 1);
      }
    }
  }

  const keys = [...created.keys()];
  return {
    labels,
    created: keys.map((k) => created.get(k) ?? 0),
    confirmed: keys.map((k) => confirmed.get(k) ?? 0),
  };
}

export function buildBookingsStatusBreakdown(bookings: AdminBookingRow[]): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  const counts = countByStatusFilter(bookings);
  const items = [
    { key: "en_attente", label: "En attente", color: "#d97706" },
    { key: "confirmee", label: "Confirmées", color: "#f59e0b" },
    { key: "en_cours", label: "En cours", color: "#2563eb" },
    { key: "terminee", label: "Terminées", color: "#6b7280" },
    { key: "annulee", label: "Annulées", color: "#dc2626" },
  ] as const;

  const validationCount = counts.needs_validation;

  return {
    labels: [
      ...(validationCount > 0 ? ["À valider"] : []),
      ...items.map((i) => i.label),
    ],
    data: [
      ...(validationCount > 0 ? [validationCount] : []),
      ...items.map((i) => counts[i.key]),
    ],
    colors: [
      ...(validationCount > 0 ? ["#f59e0b"] : []),
      ...items.map((i) => i.color),
    ],
  };
}

export const BOOKING_STATUS_FILTERS: {
  id: BookingStatusFilter;
  label: string;
}[] = [
  { id: "all", label: "Toutes" },
  { id: "needs_validation", label: "À valider" },
  { id: "en_attente", label: "En attente" },
  { id: "confirmee", label: "Confirmées" },
  { id: "en_cours", label: "En cours" },
  { id: "terminee", label: "Terminées" },
  { id: "annulee", label: "Annulées" },
];

export { STATUS_ORDER };
