import { NextRequest, NextResponse } from "next/server";
import { getVehicleCalendarMonth } from "@/lib/booking/calendar";
import { prismaErrorResponse } from "@/lib/api-handler";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const vehicleId = searchParams.get("vehicleId");
    const year = Number(searchParams.get("year") ?? new Date().getFullYear());
    const month = Number(searchParams.get("month") ?? new Date().getMonth() + 1);

    if (!vehicleId) {
      return NextResponse.json({ error: "vehicleId requis." }, { status: 400 });
    }
    if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
      return NextResponse.json({ error: "Année ou mois invalide." }, { status: 400 });
    }

    const calendar = await getVehicleCalendarMonth(vehicleId, year, month);
    return NextResponse.json(calendar);
  } catch (error) {
    return prismaErrorResponse(error, "api/bookings/calendar");
  }
}
