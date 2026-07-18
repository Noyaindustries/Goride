import { NextRequest, NextResponse } from "next/server";
import { prismaErrorResponse } from "@/lib/api-handler";
import { getCalendarVersion } from "@/lib/calendar/blocks";
import { getVehicleCalendarMonth } from "@/lib/booking/calendar";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const vehicleId = searchParams.get("vehicleId");
    const clientVersion = searchParams.get("version");
    const year = Number(searchParams.get("year") ?? new Date().getFullYear());
    const month = Number(searchParams.get("month") ?? new Date().getMonth() + 1);

    const version = await getCalendarVersion(vehicleId ?? undefined);
    const changed = clientVersion !== version;

    if (!vehicleId) {
      return NextResponse.json({
        version,
        changed,
        checkedAt: new Date().toISOString(),
      });
    }

    if (!changed && clientVersion) {
      return NextResponse.json({
        version,
        changed: false,
        vehicleId,
        checkedAt: new Date().toISOString(),
      });
    }

    const calendar = await getVehicleCalendarMonth(vehicleId, year, month);

    return NextResponse.json({
      version,
      changed: true,
      vehicleId,
      calendar,
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    return prismaErrorResponse(error, "api/calendar/sync");
  }
}
