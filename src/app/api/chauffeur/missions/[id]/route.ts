import { ChauffeurMissionStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireChauffeur } from "@/lib/auth";
import { getChauffeurMission, updateMissionStatus } from "@/lib/chauffeur/missions";

export const dynamic = "force-dynamic";

const VALID_STATUSES = new Set<string>(Object.values(ChauffeurMissionStatus));

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireChauffeur();
    const { id } = await params;
    const mission = await getChauffeurMission(user.id, id);
    if (!mission) return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
    return NextResponse.json(mission);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    const status = message.includes("Authentification") ? 401 : 403;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireChauffeur();
    const { id } = await params;
    const body = (await req.json()) as { status?: string };
    if (!body.status || !VALID_STATUSES.has(body.status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }
    await updateMissionStatus(user.id, id, body.status as ChauffeurMissionStatus);
    const mission = await getChauffeurMission(user.id, id);
    return NextResponse.json(mission);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    const status =
      message.includes("introuvable") ? 404
      : message.includes("Transition") ? 400
      : message.includes("Authentification") ? 401
      : 403;
    return NextResponse.json({ error: message }, { status });
  }
}
