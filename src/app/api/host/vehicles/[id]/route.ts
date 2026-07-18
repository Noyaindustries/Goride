import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { retireHostListing, submitHostListing } from "@/lib/host/create-vehicle";
import { prisma } from "@/lib/prisma";
import { validateAdminVehicleCategory } from "@/lib/admin/vehicle-mutations";
import { parseHostVehicleInput } from "@/lib/host/vehicle-listing";
import { VehicleListingStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id } = await params;
    const body = (await request.json()) as Record<string, unknown>;

    if (body.action === "submit") {
      await submitHostListing(user.id, id);
      return NextResponse.json({ ok: true, listingStatus: VehicleListingStatus.en_attente });
    }
    if (body.action === "retire") {
      await retireHostListing(user.id, id);
      return NextResponse.json({ ok: true, listingStatus: VehicleListingStatus.retire });
    }

    const vehicle = await prisma.vehicle.findFirst({ where: { id, ownerId: user.id } });
    if (!vehicle) {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }
    if (
      vehicle.listingStatus !== VehicleListingStatus.brouillon &&
      vehicle.listingStatus !== VehicleListingStatus.refuse
    ) {
      return NextResponse.json(
        { error: "Modification impossible : annonce en validation ou en ligne." },
        { status: 400 },
      );
    }

    const parsed = parseHostVehicleInput({ ...body, city: body.city ?? vehicle.city });
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const categoryCheck = await validateAdminVehicleCategory(parsed.category);
    if ("error" in categoryCheck) {
      return NextResponse.json({ error: categoryCheck.error }, { status: 400 });
    }

    const updated = await prisma.vehicle.update({
      where: { id },
      data: {
        city: parsed.city,
        brand: parsed.brand,
        model: parsed.model,
        year: parsed.year,
        category: parsed.category,
        transmission: parsed.transmission,
        fuelType: parsed.fuelType,
        seats: parsed.seats,
        doors: parsed.doors,
        pricePerDay: parsed.pricePerDay,
        mileage: parsed.mileage,
        fuelLevel: parsed.fuelLevel,
        licensePlate: parsed.licensePlate,
        description: parsed.description,
        color: parsed.color,
      },
    });

    return NextResponse.json({ id: updated.id, listingStatus: updated.listingStatus });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
