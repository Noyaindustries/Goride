import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { adminCreateUser } from "@/lib/admin/create-user";
import { appCorsPreflight, withAppCors } from "@/lib/http/app-cors";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const users = await prisma.user.findMany({
      select: {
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
      },
      orderBy: { createdAt: "desc" },
    });

    return withAppCors(
      request,
      NextResponse.json(
        users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          profileType: u.profileType,
          identityStatus: u.identityStatus,
          phoneVerified: u.phoneVerified,
          emailVerified: u.emailVerified,
          accountStatus: u.accountStatus,
          bookingsCount: u._count.bookings,
          createdAt: u.createdAt.toISOString(),
        })),
      ),
    );
  } catch {
    return withAppCors(request, NextResponse.json({ error: "Accès refusé" }, { status: 403 }));
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
      phone?: string;
      role?: string;
      profileType?: string;
    };

    const roleRaw = body.role?.trim();
    if (
      roleRaw !== UserRole.admin &&
      roleRaw !== UserRole.user &&
      roleRaw !== UserRole.chauffeur
    ) {
      return withAppCors(
        request,
        NextResponse.json({ error: "Rôle invalide." }, { status: 400 }),
      );
    }

    const created = await adminCreateUser({
      name: body.name ?? "",
      email: body.email ?? "",
      password: body.password ?? "",
      phone: body.phone,
      role: roleRaw,
      profileType: body.profileType === "professionnel" ? "professionnel" : "personnel",
    });

    return withAppCors(request, NextResponse.json(created, { status: 201 }));
  } catch (error) {
    if (error instanceof Error && error.message.includes("Accès")) {
      return withAppCors(request, NextResponse.json({ error: "Accès refusé" }, { status: 403 }));
    }
    const message = error instanceof Error ? error.message : "Création impossible.";
    const status =
      message.includes("existe déjà") ? 409
      : message.includes("requis") || message.includes("invalide") || message.includes("minimum")
        ? 400
        : 400;
    return withAppCors(request, NextResponse.json({ error: message }, { status }));
  }
}

export function OPTIONS(request: NextRequest) {
  return appCorsPreflight(request);
}
