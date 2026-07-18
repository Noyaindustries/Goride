import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { createHostVehicle } from "@/lib/host/create-vehicle";
import { listHostVehicles } from "@/lib/host/dashboard-data";
import { validateAdminVehicleCategory } from "@/lib/admin/vehicle-mutations";
import { parseHostVehicleInput } from "@/lib/host/vehicle-listing";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const vehicles = await listHostVehicles(user.id);
    return NextResponse.json({ vehicles });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireCurrentUser();
    const parsed = parseHostVehicleInput(await request.json());
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const categoryCheck = await validateAdminVehicleCategory(parsed.category);
    if ("error" in categoryCheck) {
      return NextResponse.json({ error: categoryCheck.error }, { status: 400 });
    }
    const vehicle = await createHostVehicle(user.id, parsed);
    return NextResponse.json({ id: vehicle.id, listingStatus: vehicle.listingStatus }, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Création impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
