import { NextResponse } from "next/server";
import { requireChauffeur } from "@/lib/auth";
import { fetchChauffeurMissionsList } from "@/lib/chauffeur/dashboard-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireChauffeur();
    const missions = await fetchChauffeurMissionsList(user.id);
    return NextResponse.json({ missions });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    const status = message.includes("Authentification") ? 401 : message.includes("chauffeur") ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
