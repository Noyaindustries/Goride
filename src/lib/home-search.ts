import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import type { VehiclePickupLocation } from "@/lib/booking-options";

export type FleetPill = "all" | "eco" | "suv" | "luxe" | "electrique";

export type HomeSearchState = {
  city: string;
  pickupLocation: VehiclePickupLocation | null;
  startDate: string;
  endDate: string;
  category: string;
  tripType: number;
};

export const CATEGORY_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Toutes catégories" },
  { value: "economique", label: "Économique" },
  { value: "compacte", label: "Berline" },
  { value: "suv", label: "SUV / 4x4" },
  { value: "premium", label: "Luxe / Premium" },
  { value: "luxe", label: "Luxe" },
  { value: "electrique", label: "Électrique" },
];

export function formatDateInput(date: Date): string {
  return date.toISOString().split("T")[0];
}

export function defaultSearchDates(): Pick<HomeSearchState, "startDate" | "endDate"> {
  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() + 1);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return { startDate: formatDateInput(start), endDate: formatDateInput(end) };
}

export function longTripEndDate(startDate: string): string {
  const start = new Date(startDate + "T12:00:00");
  start.setDate(start.getDate() + 30);
  return formatDateInput(start);
}

export function matchesFleetPill(vehicle: VehicleListItem, pill: FleetPill): boolean {
  if (pill === "all") return true;
  if (pill === "eco") return vehicle.category === "economique" || vehicle.category === "compacte";
  if (pill === "suv") return vehicle.category === "suv";
  if (pill === "luxe") return vehicle.category === "luxe" || vehicle.category === "premium";
  if (pill === "electrique") return vehicle.category === "electrique";
  return true;
}

export function resolveHomeSearchCity(search: HomeSearchState): string {
  return search.pickupLocation?.city?.trim() || search.city.trim();
}

export function buildVehiclesQuery(search: HomeSearchState): string {
  const params = new URLSearchParams();
  if (search.category) params.set("category", search.category);
  const city = resolveHomeSearchCity(search);
  if (city) params.set("city", city);
  if (search.startDate) params.set("start", search.startDate);
  if (search.endDate) params.set("end", search.endDate);
  if (search.startDate && search.endDate) params.set("onlyAvailable", "1");
  return params.toString();
}

export function buildSmartSearchQuery(
  search: HomeSearchState,
  extra?: { maxPrice?: number; minSeats?: number; q?: string },
): string {
  const base = buildVehiclesQuery(search);
  const params = new URLSearchParams(base);
  if (extra?.maxPrice != null) params.set("maxPrice", String(extra.maxPrice));
  if (extra?.minSeats != null) params.set("minSeats", String(extra.minSeats));
  if (extra?.q) params.set("q", extra.q);
  params.set("sort", "relevance");
  return params.toString();
}

export function buildVehicleDetailUrl(
  vehicleId: string,
  search: Pick<HomeSearchState, "startDate" | "endDate" | "city" | "pickupLocation">,
): string {
  const params = new URLSearchParams();
  if (search.startDate) params.set("start", search.startDate);
  if (search.endDate) params.set("end", search.endDate);
  const city = resolveHomeSearchCity({
    city: search.city,
    pickupLocation: search.pickupLocation,
  } as HomeSearchState);
  if (city) params.set("city", city);
  const qs = params.toString();
  return qs ? `/vehicules/${vehicleId}?${qs}` : `/vehicules/${vehicleId}`;
}

export function buildRechercheUrl(query: string, category: string): string {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (category) params.set("category", category);
  const qs = params.toString();
  return qs ? `/recherche?${qs}` : "/recherche";
}

export function buildCatalogUrl(search: HomeSearchState): string {
  const params = new URLSearchParams();
  if (search.category) params.set("category", search.category);
  const city = resolveHomeSearchCity(search);
  if (city) params.set("city", city);
  if (search.startDate) params.set("start", search.startDate);
  if (search.endDate) params.set("end", search.endDate);
  const qs = params.toString();
  return qs ? `/vehicules?${qs}` : "/vehicules";
}
