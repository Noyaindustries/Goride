import { NextRequest, NextResponse } from "next/server";
import { prismaErrorResponse } from "@/lib/api-handler";
import { buildFleetMapPayload, checkParkingAtPoint } from "@/lib/fleet/map-data";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const city = searchParams.get("city");
    const category = searchParams.get("category")?.trim() || null;
    const start = searchParams.get("start");
    const end = searchParams.get("end");
    const checkLat = searchParams.get("lat");
    const checkLng = searchParams.get("lng");

    const payload = await buildFleetMapPayload({ city, category, start, end });

    if (checkLat && checkLng) {
      const lat = Number(checkLat);
      const lng = Number(checkLng);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        const parking = checkParkingAtPoint(lat, lng, payload.parkingZones);
        return NextResponse.json({ ...payload, parkingCheck: parking });
      }
    }

    return NextResponse.json(payload);
  } catch (error) {
    return prismaErrorResponse(error, "api/fleet/map");
  }
}
