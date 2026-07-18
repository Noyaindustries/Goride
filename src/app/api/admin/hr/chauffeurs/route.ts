import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  adminCreateChauffeur,
  parseChauffeurList,
} from "@/lib/admin/create-chauffeur";
import { prismaErrorResponse } from "@/lib/api-handler";

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
      phone?: string;
      licenseNumber?: string;
      licenseExpiry?: string;
      yearsExperience?: number;
      languages?: string;
      serviceZones?: string;
      bio?: string;
      photoUrl?: string | null;
      attachmentUrls?: string[];
    };

    const licenseExpiry =
      body.licenseExpiry?.trim() ?
        new Date(body.licenseExpiry)
      : null;
    if (licenseExpiry && Number.isNaN(licenseExpiry.getTime())) {
      return NextResponse.json({ error: "Date de permis invalide." }, { status: 400 });
    }

    const result = await adminCreateChauffeur({
      name: body.name ?? "",
      email: body.email ?? "",
      password: body.password,
      phone: body.phone?.replace(/\s/g, "").trim() || undefined,
      licenseNumber: body.licenseNumber,
      licenseExpiry,
      yearsExperience:
        typeof body.yearsExperience === "number" ? body.yearsExperience : undefined,
      languages: parseChauffeurList(body.languages),
      serviceZones: parseChauffeurList(body.serviceZones, ["Dakar"]),
      bio: body.bio,
      photoUrl: body.photoUrl ?? null,
      attachmentUrls: body.attachmentUrls,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Accès")) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
    if (error instanceof Error) {
      const status =
        error.message.includes("existe déjà") ||
        error.message.includes("associé") ||
        error.message.includes("Impossible")
          ? 409
        : error.message.includes("requis") || error.message.includes("invalide")
          ? 400
          : 400;
      return NextResponse.json({ error: error.message }, { status });
    }
    return prismaErrorResponse(error, "api/admin/hr/chauffeurs");
  }
}
