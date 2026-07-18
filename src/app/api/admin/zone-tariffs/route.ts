import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { isServiceZone } from "@/lib/fleet/service-zones";
import { createZoneTariff, listZoneTariffs } from "@/lib/fleet/zone-tariffs";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const zoneParam = request.nextUrl.searchParams.get("zone");
    const zone =
      zoneParam && isServiceZone(zoneParam) ? zoneParam : undefined;
    const tariffs = await listZoneTariffs(zone);
    return NextResponse.json({ tariffs });
  } catch {
    return NextResponse.json(null, { status: 403 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = (await request.json()) as {
      zone?: string;
      label?: string;
      pricePerDay?: number;
      defaultRentalType?: string;
      category?: string | null;
    };
    const result = await createZoneTariff({
      zone: typeof body.zone === "string" ? body.zone : "",
      label: typeof body.label === "string" ? body.label : "",
      pricePerDay: Number(body.pricePerDay),
      defaultRentalType: body.defaultRentalType,
      category: body.category,
    });
    if (!("ok" in result)) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ tariff: result.tariff }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Création impossible." }, { status: 400 });
  }
}
