import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { syncActiveRentalVehicleGps } from "@/lib/fleet/map-data";
import { recordRentalTelemetry } from "@/lib/rental/session";
import { checkGeofence } from "@/lib/security/geofence";

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as {
      latitude?: number;
      longitude?: number;
      bookingId?: string;
    };
    if (typeof body.latitude !== "number" || typeof body.longitude !== "number") {
      return NextResponse.json({ error: "Coordonnées GPS requises." }, { status: 400 });
    }

    await syncActiveRentalVehicleGps(user.id, body.latitude, body.longitude);

    const result = await checkGeofence({
      userId: user.id,
      latitude: body.latitude,
      longitude: body.longitude,
      bookingId: body.bookingId,
    });

    let rentalAlerts: Awaited<ReturnType<typeof recordRentalTelemetry>> = [];
    if (body.bookingId) {
      rentalAlerts =
        (await recordRentalTelemetry(
          user.id,
          body.bookingId,
          body.latitude,
          body.longitude,
          result,
        )) ?? [];
    }

    return NextResponse.json({ ...result, rentalAlerts });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
