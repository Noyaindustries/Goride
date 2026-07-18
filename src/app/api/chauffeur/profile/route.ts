import { NextResponse } from "next/server";
import { requireChauffeur } from "@/lib/auth";
import { getChauffeurProfilePayload, updateChauffeurProfile } from "@/lib/chauffeur/profile";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireChauffeur();
    const data = await getChauffeurProfilePayload(user.id);
    return NextResponse.json(data);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    const status = message.includes("Authentification") ? 401 : 403;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireChauffeur();
    const body = (await req.json()) as {
      bio?: string;
      licenseNumber?: string;
      yearsExperience?: number;
      languages?: string[];
      serviceZones?: string[];
    };
    const profile = await updateChauffeurProfile(user.id, {
      bio: typeof body.bio === "string" ? body.bio.slice(0, 500) : undefined,
      licenseNumber:
        typeof body.licenseNumber === "string" ? body.licenseNumber.slice(0, 40) : undefined,
      yearsExperience:
        typeof body.yearsExperience === "number" && body.yearsExperience >= 0
          ? Math.min(body.yearsExperience, 50)
          : undefined,
      languages: Array.isArray(body.languages)
        ? body.languages.filter((l) => typeof l === "string").slice(0, 10)
        : undefined,
      serviceZones: Array.isArray(body.serviceZones)
        ? body.serviceZones.filter((z) => typeof z === "string").slice(0, 10)
        : undefined,
    });
    return NextResponse.json({ profile });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    const status = message.includes("Authentification") ? 401 : 403;
    return NextResponse.json({ error: message }, { status });
  }
}
