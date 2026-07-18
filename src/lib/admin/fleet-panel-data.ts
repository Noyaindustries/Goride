import type { AdminFleetRow, AdminStats } from "@/components/admin/admin-types";

export type FleetStatusFilter =
  | "all"
  | "disponible"
  | "reserve"
  | "en_location"
  | "maintenance"
  | "hors_service"
  | "pending_host"
  | "high_mileage";

export type FleetSortKey = "label" | "city" | "mileage" | "price" | "status";

export const FLEET_STATUS_FILTERS: { id: FleetStatusFilter; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "disponible", label: "Disponibles" },
  { id: "reserve", label: "Réservés" },
  { id: "en_location", label: "En location" },
  { id: "maintenance", label: "Maintenance" },
  { id: "hors_service", label: "Hors service" },
  { id: "pending_host", label: "Annonces hôtes" },
  { id: "high_mileage", label: "≥ 80 000 km" },
];

export const FLEET_STATUS_LABELS: Record<string, string> = {
  disponible: "Disponible",
  reserve: "Réservé",
  en_location: "En location",
  maintenance: "Maintenance",
  hors_service: "Hors service",
};

const HIGH_MILEAGE_KM = 80_000;

export function countByFleetStatusFilter(fleet: AdminFleetRow[]): Record<FleetStatusFilter, number> {
  return {
    all: fleet.length,
    disponible: fleet.filter((v) => v.status === "disponible").length,
    reserve: fleet.filter((v) => v.status === "reserve").length,
    en_location: fleet.filter((v) => v.status === "en_location").length,
    maintenance: fleet.filter((v) => v.status === "maintenance").length,
    hors_service: fleet.filter((v) => v.status === "hors_service").length,
    pending_host: fleet.filter((v) => v.ownerId && v.listingStatus === "en_attente").length,
    high_mileage: fleet.filter((v) => v.mileage >= HIGH_MILEAGE_KM).length,
  };
}

export function filterFleetList(
  fleet: AdminFleetRow[],
  options: {
    search: string;
    cityFilter?: string;
    statusFilter: FleetStatusFilter;
    sort: FleetSortKey;
    sortDesc: boolean;
  },
): AdminFleetRow[] {
  const q = options.search.trim().toLowerCase();
  let rows = fleet.filter((v) => {
    if (options.cityFilter && v.agencyCity !== options.cityFilter) return false;
    if (options.statusFilter === "pending_host") {
      if (!v.ownerId || v.listingStatus !== "en_attente") return false;
    } else if (options.statusFilter === "high_mileage") {
      if (v.mileage < HIGH_MILEAGE_KM) return false;
    } else if (options.statusFilter !== "all" && v.status !== options.statusFilter) {
      return false;
    }
    if (!q) return true;
    return (
      v.label.toLowerCase().includes(q) ||
      v.licensePlate.toLowerCase().includes(q) ||
      v.agencyCity.toLowerCase().includes(q) ||
      v.agencyName.toLowerCase().includes(q) ||
      v.category.toLowerCase().includes(q)
    );
  });

  const dir = options.sortDesc ? -1 : 1;
  rows = [...rows].sort((a, b) => {
    if (options.sort === "city") {
      return a.agencyCity.localeCompare(b.agencyCity, "fr") * dir || a.label.localeCompare(b.label, "fr");
    }
    if (options.sort === "mileage") return (a.mileage - b.mileage) * dir;
    if (options.sort === "price") return (a.pricePerDay - b.pricePerDay) * dir;
    if (options.sort === "status") return a.status.localeCompare(b.status, "fr") * dir;
    return a.label.localeCompare(b.label, "fr") * dir;
  });

  return rows;
}

export function getPendingHostListings(fleet: AdminFleetRow[]): AdminFleetRow[] {
  return fleet
    .filter((v) => v.ownerId && v.listingStatus === "en_attente")
    .slice(0, 8);
}

export function getFleetAttentionVehicles(fleet: AdminFleetRow[]): AdminFleetRow[] {
  return fleet
    .filter((v) => v.status === "maintenance" || v.status === "hors_service")
    .sort((a, b) => b.mileage - a.mileage)
    .slice(0, 8);
}

export function buildFleetByCity(fleet: AdminFleetRow[]): {
  city: string;
  total: number;
  available: number;
  rented: number;
  unavailable: number;
}[] {
  const map = new Map<string, { total: number; available: number; rented: number; unavailable: number }>();

  for (const v of fleet) {
    const city = v.agencyCity || "—";
    const row = map.get(city) ?? { total: 0, available: 0, rented: 0, unavailable: 0 };
    row.total += 1;
    if (v.status === "disponible") row.available += 1;
    else if (v.status === "reserve" || v.status === "en_location") row.rented += 1;
    else row.unavailable += 1;
    map.set(city, row);
  }

  return [...map.entries()]
    .map(([city, counts]) => ({ city, ...counts }))
    .sort((a, b) => b.total - a.total);
}

export function buildFleetStatusBreakdown(fleet: AdminFleetRow[]): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  const items = [
    { key: "disponible", label: "Disponibles", color: "#16a34a" },
    { key: "reserve", label: "Réservés", color: "#f59e0b" },
    { key: "en_location", label: "En location", color: "#2563eb" },
    { key: "maintenance", label: "Maintenance", color: "#d97706" },
    { key: "hors_service", label: "Hors service", color: "#dc2626" },
  ] as const;

  return {
    labels: items.map((i) => i.label),
    data: items.map((i) => fleet.filter((v) => v.status === i.key).length),
    colors: items.map((i) => i.color),
  };
}

export function buildFleetCategoryBreakdown(fleet: AdminFleetRow[]): {
  labels: string[];
  data: number[];
} {
  const counts = new Map<string, number>();
  for (const v of fleet) {
    counts.set(v.category, (counts.get(v.category) ?? 0) + 1);
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  return {
    labels: sorted.map(([c]) => c.charAt(0).toUpperCase() + c.slice(1)),
    data: sorted.map(([, n]) => n),
  };
}

export function exportFleetCsv(rows: AdminFleetRow[]) {
  const header = [
    "Véhicule",
    "Immatriculation",
    "Ville",
    "Catégorie",
    "Statut",
    "Tarif/h",
    "Km",
    "Carburant %",
    "Hôte",
    "Annonce",
  ];
  const lines = rows.map((v) =>
    [
      v.label,
      v.licensePlate,
      v.agencyCity,
      v.category,
      v.status,
      v.pricePerDay,
      v.mileage,
      v.fuelLevel,
      v.ownerId ? "oui" : "non",
      v.listingStatus ?? "",
    ].join(";"),
  );
  const blob = new Blob([[header.join(";"), ...lines].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "flotte-goride.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export function buildFleetKpis(stats: AdminStats | null, fleet: AdminFleetRow[]) {
  const pendingHost = fleet.filter((v) => v.ownerId && v.listingStatus === "en_attente").length;
  const maintenance = fleet.filter((v) => v.status === "maintenance" || v.status === "hors_service").length;
  const disponible = fleet.filter((v) => v.status === "disponible").length;
  const enCirculation = fleet.filter((v) => v.status === "reserve" || v.status === "en_location").length;
  const occupancy = stats?.occupancyRate ?? 0;
  const availability =
    fleet.length > 0 ? Math.round((disponible / fleet.length) * 1000) / 10 : 0;

  return { pendingHost, maintenance, disponible, enCirculation, occupancy, availability, total: fleet.length };
}
