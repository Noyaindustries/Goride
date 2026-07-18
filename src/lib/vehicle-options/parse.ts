import { normalizeVehicleOptionSelections } from "@/lib/vehicle-options/pricing";
import type { VehicleOptionSelection } from "@/lib/vehicle-options/types";

export function parseVehicleOptionsFromBody(body: unknown): VehicleOptionSelection[] {
  if (!body || typeof body !== "object") return [];
  const raw = (body as { vehicleOptions?: unknown }).vehicleOptions;
  return normalizeVehicleOptionSelections(raw);
}

export function parseVehicleOptionsFromQuery(searchParams: URLSearchParams): VehicleOptionSelection[] {
  const json = searchParams.get("vehicleOptions");
  if (!json) return [];
  try {
    return normalizeVehicleOptionSelections(JSON.parse(json));
  } catch {
    return [];
  }
}
