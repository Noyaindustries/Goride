import { NextResponse } from "next/server";
import {
  isRoadsideAssistanceEnabled,
  ROADSIDE_ASSISTANCE_PACKAGES,
  ROADSIDE_BENEFITS,
  ROADSIDE_INCIDENT_OPTIONS,
  defaultRoadsideAssistanceSelection,
} from "@/lib/roadside-assistance/catalog";

export async function GET() {
  return NextResponse.json({
    enabled: isRoadsideAssistanceEnabled(),
    packages: ROADSIDE_ASSISTANCE_PACKAGES,
    benefits: ROADSIDE_BENEFITS,
    incidentTypes: ROADSIDE_INCIDENT_OPTIONS,
    defaultSelection: defaultRoadsideAssistanceSelection(),
  });
}
