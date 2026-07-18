import { NextRequest, NextResponse } from "next/server";
import { VehicleListingStatus, VehicleStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import {
  parseAdminVehicleCreate,
  parseAdminVehicleDraft,
  validateAdminVehicleCategory,
} from "@/lib/admin/vehicle-mutations";
import { recordVehicleHistory } from "@/lib/fleet/history";
import {
  buildDefaultSpecs,
  buildPanorama360FromGallery,
  defaultInteriorHotspots,
} from "@/lib/fleet/vehicle-specs";
import { galleryForAdminVehicle } from "@/lib/admin/vehicle-gallery";
import { publishAdminFleetVehicle } from "@/lib/fleet/listing-status";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = await request.json();
    const asDraft =
      raw &&
      typeof raw === "object" &&
      (raw as Record<string, unknown>).asDraft === true;

    const parsed = asDraft
      ? parseAdminVehicleDraft(raw)
      : parseAdminVehicleCreate(raw);
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const categoryCheck = await validateAdminVehicleCategory(parsed.category);
    if ("error" in categoryCheck) {
      return NextResponse.json({ error: categoryCheck.error }, { status: 400 });
    }

    let licensePlate = parsed.licensePlate;
    if (asDraft) {
      let plateTaken = await prisma.vehicle.findUnique({ where: { licensePlate } });
      let attempts = 0;
      while (plateTaken && attempts < 5) {
        licensePlate = `BR-${Date.now().toString(36).slice(-8).toUpperCase()}${attempts}`;
        plateTaken = await prisma.vehicle.findUnique({ where: { licensePlate } });
        attempts += 1;
      }
      if (plateTaken) {
        return NextResponse.json({ error: "Immatriculation brouillon en conflit." }, { status: 409 });
      }
    } else {
      const plateTaken = await prisma.vehicle.findUnique({ where: { licensePlate } });
      if (plateTaken) {
        return NextResponse.json({ error: "Cette immatriculation existe déjà." }, { status: 409 });
      }
    }

    const gallery = galleryForAdminVehicle(
      parsed.brand,
      parsed.model,
      parsed.category,
      parsed.imageUrls,
    );
    const specs = buildDefaultSpecs({
      brand: parsed.brand,
      model: parsed.model,
      year: parsed.year,
      category: parsed.category,
      fuelType: parsed.fuelType,
      transmission: parsed.transmission,
      seats: parsed.seats,
    });

    const vehicle = await prisma.vehicle.create({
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
        defaultRentalType: parsed.defaultRentalType,
        operatesAbidjan: parsed.operatesAbidjan,
        operatesHorsAbidjan: parsed.operatesHorsAbidjan,
        abidjanTariffId: parsed.abidjanTariffId,
        horsAbidjanTariffId: parsed.horsAbidjanTariffId,
        pricePerDayAbidjan: parsed.pricePerDayAbidjan,
        pricePerDayHorsAbidjan: parsed.pricePerDayHorsAbidjan,
        mileage: parsed.mileage,
        fuelLevel: parsed.fuelLevel,
        licensePlate,
        features: [],
        status: asDraft ? VehicleStatus.maintenance : (parsed.status ?? VehicleStatus.disponible),
        listingStatus: asDraft ? VehicleListingStatus.brouillon : VehicleListingStatus.publie,
        publishedAt: asDraft ? null : new Date(),
        imageUrl: gallery[0],
        imageUrls: gallery,
        panorama360Urls: buildPanorama360FromGallery(gallery),
        interiorTourUrl: gallery[0],
        interiorHotspots: defaultInteriorHotspots(),
        specs,
        description:
          parsed.description ??
          `${parsed.brand} ${parsed.model} — véhicule ${parsed.category} disponible en location.`,
        isFeatured: parsed.isFeatured ?? false,
      },
    });

    await recordVehicleHistory({
      vehicleId: vehicle.id,
      type: "note",
      title: asDraft ? "Brouillon flotte" : "Ajout à la flotte",
      description: asDraft
        ? "Brouillon enregistré depuis l'administration."
        : "Véhicule créé depuis l'administration.",
      mileage: vehicle.mileage,
    });

    if (!asDraft) {
      await publishAdminFleetVehicle(vehicle.id);
    }

    return NextResponse.json({ id: vehicle.id, draft: asDraft }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Création impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
