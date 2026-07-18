import { NextRequest, NextResponse } from "next/server";
import { AccountStatus, UserRole } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { ensureChauffeurProfile } from "@/lib/chauffeur/profile";
import {
  mapAdminUserResponse,
  setUserAccountStatus,
  softDeleteUser,
} from "@/lib/admin/manage-user";
import { revokeAllSessionsExcept } from "@/lib/auth/session-manager";
import { prisma } from "@/lib/prisma";
import { isObjectId } from "@/lib/security/object-id";

type RouteContext = { params: Promise<{ id: string }> };

const adminUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  profileType: true,
  identityStatus: true,
  phoneVerified: true,
  emailVerified: true,
  accountStatus: true,
  createdAt: true,
  _count: { select: { bookings: true } },
} as const;

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    if (!isObjectId(id)) {
      return NextResponse.json({ error: "Identifiant invalide" }, { status: 400 });
    }

    const body = (await request.json()) as { role?: string; accountStatus?: string };
    if (!body.role && !body.accountStatus) {
      return NextResponse.json({ error: "Aucune modification demandée" }, { status: 400 });
    }

    if (body.accountStatus === AccountStatus.active || body.accountStatus === AccountStatus.blocked) {
      const updated = await setUserAccountStatus(admin.id, id, body.accountStatus);
      return NextResponse.json(updated);
    }

    if (body.accountStatus) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }

    if (
      body.role !== UserRole.admin &&
      body.role !== UserRole.user &&
      body.role !== UserRole.chauffeur
    ) {
      return NextResponse.json({ error: "Rôle invalide" }, { status: 400 });
    }

    if (id === admin.id && body.role !== UserRole.admin) {
      return NextResponse.json(
        { error: "Vous ne pouvez pas retirer votre propre accès admin" },
        { status: 400 },
      );
    }

    const previous = await prisma.user.findUnique({
      where: { id },
      select: { role: true, accountStatus: true },
    });
    if (!previous) {
      return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });
    }
    if (previous.accountStatus === AccountStatus.deleted) {
      return NextResponse.json({ error: "Ce compte est supprimé" }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role: body.role },
      select: adminUserSelect,
    });

    if (body.role === UserRole.chauffeur) {
      await ensureChauffeurProfile(id);
    }

    if (previous.role !== body.role) {
      await revokeAllSessionsExcept(id);
    }

    return NextResponse.json(mapAdminUserResponse(updated));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Mise à jour impossible";
    const status = message.includes("introuvable") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    if (!isObjectId(id)) {
      return NextResponse.json({ error: "Identifiant invalide" }, { status: 400 });
    }

    const deleted = await softDeleteUser(admin.id, id);
    return NextResponse.json(deleted);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Suppression impossible";
    const status = message.includes("introuvable") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
