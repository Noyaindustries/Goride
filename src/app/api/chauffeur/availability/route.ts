import { ChauffeurOnlineStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireChauffeur } from "@/lib/auth";
import { updateChauffeurOnlineStatus } from "@/lib/chauffeur/profile";

export const dynamic = "force-dynamic";

const VALID = new Set<string>(Object.values(ChauffeurOnlineStatus));

export async function PATCH(req: Request) {
  try {
    const user = await requireChauffeur();
    const body = (await req.json()) as { onlineStatus?: string };
    if (!body.onlineStatus || !VALID.has(body.onlineStatus)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }
    const profile = await updateChauffeurOnlineStatus(
      user.id,
      body.onlineStatus as ChauffeurOnlineStatus,
    );
    return NextResponse.json({ onlineStatus: profile.onlineStatus });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    const status = message.includes("Authentification") ? 401 : 403;
    return NextResponse.json({ error: message }, { status });
  }
}
