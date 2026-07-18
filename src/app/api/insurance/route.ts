import { NextResponse } from "next/server";
import {
  INSURANCE_ADDONS,
  INSURANCE_CATEGORIES,
  INSURANCE_PACKAGES,
  isInsuranceEnabled,
} from "@/lib/insurance/catalog";
import { defaultInsuranceSelection } from "@/lib/insurance/catalog";

export async function GET() {
  return NextResponse.json({
    enabled: isInsuranceEnabled(),
    categories: INSURANCE_CATEGORIES,
    packages: INSURANCE_PACKAGES,
    addons: INSURANCE_ADDONS,
    defaultSelection: defaultInsuranceSelection(),
  });
}
