import { NextRequest, NextResponse } from "next/server";
import { VehicleDamageSeverity } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { publicDamagePhotoUrl } from "@/lib/fleet/condition";
import { saveDamagePhoto } from "@/lib/fleet/damage-storage";
import { recordVehicleHistory } from "@/lib/fleet/history";
import { prisma } from "@/lib/prisma";

const SEVERITIES: VehicleDamageSeverity[] = [
  VehicleDamageSeverity.leger,
  VehicleDamageSeverity.modere,
  VehicleDamageSeverity.majeur,
];

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id: vehicleId } = await params;
    const body = (await request.json()) as {
      title?: string;
      description?: string;
      location?: string;
      severity?: VehicleDamageSeverity;
      photos?: { data: string; mime?: string }[];
    };

    if (!body.title?.trim()) {
      return NextResponse.json({ error: "Titre requis" }, { status: 400 });
    }
    if (body.severity && !SEVERITIES.includes(body.severity)) {
      return NextResponse.json({ error: "Sévérité invalide" }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }

    const damage = await prisma.vehicleDamage.create({
      data: {
        vehicleId,
        title: body.title.trim(),
        description: body.description,
        location: body.location,
        severity: body.severity ?? VehicleDamageSeverity.leger,
      },
    });

    const photoPaths: string[] = [];
    const photos = body.photos?.slice(0, 5) ?? [];
    for (let i = 0; i < photos.length; i++) {
      const p = photos[i]!;
      const base64 = p.data.includes(",") ? p.data.split(",")[1]! : p.data;
      const buffer = Buffer.from(base64, "base64");
      const rel = await saveDamagePhoto(
        vehicleId,
        damage.id,
        i,
        buffer,
        p.mime ?? "image/jpeg",
      );
      photoPaths.push(rel);
    }

    if (photoPaths.length > 0) {
      await prisma.vehicleDamage.update({
        where: { id: damage.id },
        data: { photoUrls: photoPaths },
      });
    }

    await recordVehicleHistory({
      vehicleId,
      type: "damage",
      title: `Dommage signalé : ${damage.title}`,
      description: body.location,
      mileage: vehicle.mileage,
    });

    return NextResponse.json(
      {
        id: damage.id,
        photoUrls: photoPaths.map(publicDamagePhotoUrl),
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ error: "Enregistrement impossible" }, { status: 400 });
  }
}
