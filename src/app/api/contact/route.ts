import { NextRequest, NextResponse } from "next/server";
import { createContactLead } from "@/lib/inbox/contact-leads";
import { prismaErrorResponse } from "@/lib/api-handler";
import { isContactHoneypotTriggered } from "@/lib/security/contact-spam";

type ContactBody = {
  name?: string;
  company?: string;
  email?: string;
  fleetSize?: string;
  type?: "enterprise" | "general";
  source?: string;
};

export async function POST(request: NextRequest) {
  let body: ContactBody;
  try {
    body = (await request.json()) as ContactBody;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }

  if (isContactHoneypotTriggered(body)) {
    return NextResponse.json({
      ok: true,
      message: "Votre demande a été enregistrée. Un expert vous contactera sous 24h.",
    });
  }

  const name = body.name?.trim();
  const email = body.email?.trim();

  if (!name || name.length < 2) {
    return NextResponse.json({ error: "Nom requis" }, { status: 400 });
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Email invalide" }, { status: 400 });
  }

  try {
    const lead = await createContactLead({
      name,
      email,
      company: body.company?.trim() ?? null,
      fleetSize: body.fleetSize ?? null,
      type: body.type ?? "enterprise",
      source: body.source ?? "home_modal",
    });

    return NextResponse.json({
      ok: true,
      id: lead.id,
      message: "Votre demande a été enregistrée. Un expert vous contactera sous 24h.",
      lead: {
        name,
        company: body.company?.trim() ?? null,
        email,
        fleetSize: body.fleetSize ?? null,
        type: body.type ?? "enterprise",
      },
    });
  } catch (error) {
    return prismaErrorResponse(error, "api/contact");
  }
}
