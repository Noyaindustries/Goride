import type { VehicleListItem } from "@/components/vehicles/VehicleCard";

type VehiclesApiResponse = { vehicles?: VehicleListItem[] } | VehicleListItem[];

export function parseVehiclesListResponse(data: VehiclesApiResponse): VehicleListItem[] {
  if (Array.isArray(data)) return data;
  return data.vehicles ?? [];
}
