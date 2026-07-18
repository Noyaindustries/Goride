import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { checkGeofence } from "@/lib/security/geofence";
import { buildActiveRentalSession, recordRentalTelemetry } from "@/lib/rental/session";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { bookingId } = await params;
    const body = (await request.json()) as { latitude?: number; longitude?: number };

    if (typeof body.latitude !== "number" || typeof body.longitude !== "number") {
      return NextResponse.json({ error: "GPS requis." }, { status: 400 });
    }

    const geofence = await checkGeofence({
      userId: user.id,
      latitude: body.latitude,
      longitude: body.longitude,
      bookingId,
    });

    const alerts = await recordRentalTelemetry(
      user.id,
      bookingId,
      body.latitude,
      body.longitude,
      geofence,
    );

    const session = await buildActiveRentalSession(user.id, bookingId);

    return NextResponse.json({
      geofence,
      alerts: alerts ?? [],
      session,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Télémétrie impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
