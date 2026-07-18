import { NextRequest, NextResponse } from "next/server";
import { prismaErrorResponse } from "@/lib/api-handler";
import { buildAvailabilityForecast } from "@/lib/calendar/forecast";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const vehicleId = searchParams.get("vehicleId");
    const days = Number(searchParams.get("days") ?? 30);

    if (!vehicleId) {
      return NextResponse.json({ error: "vehicleId requis." }, { status: 400 });
    }
    if (!Number.isFinite(days) || days < 1 || days > 90) {
      return NextResponse.json({ error: "Paramètre days invalide (1–90)." }, { status: 400 });
    }

    const forecast = await buildAvailabilityForecast(vehicleId, days);
    return NextResponse.json(forecast);
  } catch (error) {
    return prismaErrorResponse(error, "api/calendar/forecast");
  }
}
