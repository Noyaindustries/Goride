import { NextResponse } from "next/server";
import {
  ADDITIONAL_SERVICE_CATEGORIES,
  ADDITIONAL_SERVICES_CATALOG,
  catalogByCategory,
  isAdditionalServicesEnabled,
} from "@/lib/additional-services/catalog";

export async function GET() {
  return NextResponse.json({
    enabled: isAdditionalServicesEnabled(),
    categories: ADDITIONAL_SERVICE_CATEGORIES,
    services: ADDITIONAL_SERVICES_CATALOG,
    byCategory: catalogByCategory(),
  });
}
