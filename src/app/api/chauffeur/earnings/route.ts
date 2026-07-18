import { NextResponse } from "next/server";
import { requireChauffeur } from "@/lib/auth";
import { fetchChauffeurEarnings } from "@/lib/chauffeur/dashboard-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireChauffeur();
    const data = await fetchChauffeurEarnings(user.id);
    return NextResponse.json(data);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    const status = message.includes("Authentification") ? 401 : 403;
    return NextResponse.json({ error: message }, { status });
  }
}
