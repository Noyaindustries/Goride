import { NextRequest, NextResponse } from "next/server";
import { ProfileType } from "@prisma/client";
import { requireCurrentUser } from "@/lib/auth";
import { activateProfile, ensureDefaultProfiles, listProfiles } from "@/lib/auth/profiles";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    await ensureDefaultProfiles(user);
    const profiles = await listProfiles(user.id);
    return NextResponse.json(
      profiles.map((p) => ({
        id: p.id,
        type: p.type,
        label: p.label,
        companyName: p.companyName,
        isDefault: p.isDefault,
      })),
    );
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as {
      type?: ProfileType;
      label?: string;
      companyName?: string;
    };
    if (!body.type || !body.label?.trim()) {
      return NextResponse.json({ error: "Type et libellé requis." }, { status: 400 });
    }
    const profile = await prisma.userProfile.create({
      data: {
        userId: user.id,
        type: body.type,
        label: body.label.trim(),
        companyName: body.companyName?.trim() || null,
      },
    });
    return NextResponse.json(profile, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as { profileId?: string };
    if (!body.profileId) {
      return NextResponse.json({ error: "profileId requis." }, { status: 400 });
    }
    const profile = await activateProfile(user.id, body.profileId);
    if (!profile) {
      return NextResponse.json({ error: "Profil introuvable." }, { status: 404 });
    }
    return NextResponse.json({
      id: profile.id,
      type: profile.type,
      label: profile.label,
      isDefault: true,
    });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
