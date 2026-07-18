import { NextRequest, NextResponse } from "next/server";
import { AvailabilityAlertStatus } from "@prisma/client";
import { prismaErrorResponse } from "@/lib/api-handler";
import { requireAuthUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkAndNotifyAlerts } from "@/lib/search/alerts";

export async function GET() {
  try {
    const userId = await requireAuthUserId();
    const alerts = await prisma.availabilityAlert.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ alerts });
  } catch (error) {
    if (error instanceof Error && error.message === "Authentification requise") {
      return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
    }
    return prismaErrorResponse(error, "api/search/alerts GET");
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await requireAuthUserId();
    const body = (await request.json()) as Record<string, unknown>;

    const alert = await prisma.availabilityAlert.create({
      data: {
        userId,
        city: typeof body.city === "string" ? body.city : undefined,
        category: typeof body.category === "string" ? body.category : undefined,
        startDate: typeof body.startDate === "string" ? body.startDate : undefined,
        endDate: typeof body.endDate === "string" ? body.endDate : undefined,
        maxPrice: typeof body.maxPrice === "number" ? body.maxPrice : undefined,
        minSeats: typeof body.minSeats === "number" ? body.minSeats : undefined,
        fuelType: typeof body.fuelType === "string" ? body.fuelType : undefined,
        transmission: typeof body.transmission === "string" ? body.transmission : undefined,
      },
    });

    const check = await checkAndNotifyAlerts(userId);
    const justNotified = check.notifiedIds.includes(alert.id);

    return NextResponse.json(
      {
        alert: justNotified
          ? await prisma.availabilityAlert.findUnique({ where: { id: alert.id } })
          : alert,
        immediateMatch: justNotified,
        push: check.push,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "Authentification requise") {
      return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
    }
    return prismaErrorResponse(error, "api/search/alerts POST");
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const userId = await requireAuthUserId();
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "id requis." }, { status: 400 });
    }

    await prisma.availabilityAlert.updateMany({
      where: { id, userId },
      data: { status: AvailabilityAlertStatus.cancelled },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Authentification requise") {
      return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
    }
    return prismaErrorResponse(error, "api/search/alerts DELETE");
  }
}
