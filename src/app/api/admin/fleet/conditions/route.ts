import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { listAdminFleetConditions } from "@/lib/fleet/admin-fleet-conditions";

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json(await listAdminFleetConditions());
  } catch {
    return NextResponse.json(null, { status: 403 });
  }
}
