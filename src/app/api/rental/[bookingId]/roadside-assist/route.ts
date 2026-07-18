import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import type { RoadsideAssistIncidentType } from "@/lib/roadside-assistance/catalog";
import {
  createRoadsideAssistRequest,
  listRoadsideAssistRequests,
} from "@/lib/roadside-assistance/requests";

const INCIDENT_TYPES = new Set<string>([
  "sos_24_7",
  "breakdown_towing",
  "replacement_vehicle",
  "emergency_medical",
]);

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ bookingId: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { bookingId } = await context.params;
    const requests = await listRoadsideAssistRequests(user.id, bookingId);
    return NextResponse.json({ requests });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ bookingId: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { bookingId } = await context.params;
    const body = (await request.json()) as {
      incidentType?: string;
      latitude?: number;
      longitude?: number;
      notes?: string;
    };

    const incidentType = body.incidentType;
    if (!incidentType || !INCIDENT_TYPES.has(incidentType)) {
      return NextResponse.json({ error: "Type d'incident invalide." }, { status: 400 });
    }

    const created = await createRoadsideAssistRequest(user.id, bookingId, {
      incidentType: incidentType as RoadsideAssistIncidentType,
      latitude: Number(body.latitude),
      longitude: Number(body.longitude),
      notes: body.notes,
    });

    return NextResponse.json({ request: created });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur";
    const status = message.includes("Non authentifié") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
