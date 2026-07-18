import { NextResponse } from "next/server";
import {
  catalogByCategory,
  isVehicleOptionsEnabled,
  VEHICLE_OPTION_CATEGORIES,
  VEHICLE_OPTIONS_CATALOG,
} from "@/lib/vehicle-options/catalog";

export async function GET() {
  return NextResponse.json({
    enabled: isVehicleOptionsEnabled(),
    categories: VEHICLE_OPTION_CATEGORIES,
    options: VEHICLE_OPTIONS_CATALOG,
    byCategory: catalogByCategory(),
  });
}
