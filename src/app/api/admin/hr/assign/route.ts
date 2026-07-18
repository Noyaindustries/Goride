import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { assignMissionFromBooking } from "@/lib/chauffeur/missions";
import { prismaErrorResponse } from "@/lib/api-handler";

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = (await request.json()) as { bookingId?: string; chauffeurId?: string };
    const { bookingId, chauffeurId } = body;
    if (!bookingId || !chauffeurId) {
      return NextResponse.json(
        { error: "bookingId et chauffeurId sont requis." },
        { status: 400 },
      );
    }
    const mission = await assignMissionFromBooking(chauffeurId, bookingId);
    return NextResponse.json({
      ok: true,
      missionId: mission.id,
      chauffeurId: mission.chauffeurId,
      bookingId: mission.bookingId,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Accès")) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return prismaErrorResponse(error, "api/admin/hr/assign");
  }
}
