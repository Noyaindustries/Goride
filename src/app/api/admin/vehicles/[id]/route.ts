import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  parseAdminVehiclePatch,
  validateAdminVehicleCategory,
} from "@/lib/admin/vehicle-mutations";
import { recordVehicleHistory } from "@/lib/fleet/history";
import { serializeVehicleDetail } from "@/lib/fleet/serialize";
import { serializeVehicleZoneFields } from "@/lib/fleet/vehicle-zone-pricing";
import {
  formPriceFromStoredHourlyRate,
  normalizeVehicleRentalType,
} from "@/lib/fleet/vehicle-pricing";
import {
  buildDefaultSpecs,
  buildPanorama360FromGallery,
} from "@/lib/fleet/vehicle-specs";
import { galleryForAdminVehicle } from "@/lib/admin/vehicle-gallery";
import { deleteAdminVehicle } from "@/lib/admin/delete-vehicle";
import { publishAdminFleetVehicle } from "@/lib/fleet/listing-status";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const vehicle = await prisma.vehicle.findUnique({
      where: { id },
    });
    if (!vehicle) {
      return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    }
    const defaultRentalType = normalizeVehicleRentalType(vehicle.defaultRentalType);
    return NextResponse.json({
      ...serializeVehicleDetail(vehicle),
      licensePlate: vehicle.licensePlate,
      city: vehicle.city,
      description: vehicle.description,
      imageUrls: vehicle.imageUrls ?? [],
      isFeatured: vehicle.isFeatured,
      defaultRentalType,
      ...serializeVehicleZoneFields(vehicle),
      useCustomAbidjanPrice: vehicle.pricePerDayAbidjan != null,
      useCustomHorsAbidjanPrice: vehicle.pricePerDayHorsAbidjan != null,
      customAbidjanPrice: vehicle.pricePerDayAbidjan
        ? formPriceFromStoredHourlyRate(vehicle.pricePerDayAbidjan, defaultRentalType)
        : null,
      customHorsAbidjanPrice: vehicle.pricePerDayHorsAbidjan
        ? formPriceFromStoredHourlyRate(vehicle.pricePerDayHorsAbidjan, defaultRentalType)
        : null,
    });
  } catch {
    return NextResponse.json(null, { status: 403 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const raw = await request.json();
    const publish =
      raw &&
      typeof raw === "object" &&
      (raw as Record<string, unknown>).publish === true;
    const parsed = parseAdminVehiclePatch(raw);
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    if (parsed.category !== undefined) {
      const categoryCheck = await validateAdminVehicleCategory(parsed.category);
      if ("error" in categoryCheck) {
        return NextResponse.json({ error: categoryCheck.error }, { status: 400 });
      }
    }

    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    }

    if (parsed.licensePlate && parsed.licensePlate !== existing.licensePlate) {
      const plateTaken = await prisma.vehicle.findUnique({
        where: { licensePlate: parsed.licensePlate },
      });
      if (plateTaken) {
        return NextResponse.json({ error: "Cette immatriculation existe déjà." }, { status: 409 });
      }
    }

    const brand = parsed.brand ?? existing.brand;
    const model = parsed.model ?? existing.model;
    const category = parsed.category ?? existing.category;
    const year = parsed.year ?? existing.year;
    const transmission = parsed.transmission ?? existing.transmission;
    const fuelType = parsed.fuelType ?? existing.fuelType;
    const seats = parsed.seats ?? existing.seats;

    const identityChanged =
      brand !== existing.brand ||
      model !== existing.model ||
      category !== existing.category;

    const gallery =
      parsed.imageUrls !== undefined
        ? galleryForAdminVehicle(brand, model, category, parsed.imageUrls)
        : identityChanged
          ? galleryForAdminVehicle(brand, model, category)
          : null;

    const specs = identityChanged
      ? buildDefaultSpecs({
          brand,
          model,
          year,
          category,
          fuelType,
          transmission,
          seats,
        })
      : undefined;

    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: {
        ...(parsed.city ? { city: parsed.city } : {}),
        ...(parsed.brand ? { brand: parsed.brand } : {}),
        ...(parsed.model ? { model: parsed.model } : {}),
        ...(parsed.year !== undefined ? { year: parsed.year } : {}),
        ...(parsed.category ? { category: parsed.category } : {}),
        ...(parsed.transmission ? { transmission: parsed.transmission } : {}),
        ...(parsed.fuelType ? { fuelType: parsed.fuelType } : {}),
        ...(parsed.seats !== undefined ? { seats: parsed.seats } : {}),
        ...(parsed.doors !== undefined ? { doors: parsed.doors } : {}),
        ...(parsed.mileage !== undefined ? { mileage: parsed.mileage } : {}),
        ...(parsed.fuelLevel !== undefined ? { fuelLevel: parsed.fuelLevel } : {}),
        ...(parsed.pricePerDay !== undefined ? { pricePerDay: parsed.pricePerDay } : {}),
        ...(parsed.licensePlate ? { licensePlate: parsed.licensePlate } : {}),
        ...(parsed.status ? { status: parsed.status } : {}),
        ...(parsed.description !== undefined ? { description: parsed.description } : {}),
        ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
        ...(parsed.defaultRentalType !== undefined
          ? { defaultRentalType: parsed.defaultRentalType }
          : {}),
        ...(parsed.operatesAbidjan !== undefined
          ? { operatesAbidjan: parsed.operatesAbidjan }
          : {}),
        ...(parsed.operatesHorsAbidjan !== undefined
          ? { operatesHorsAbidjan: parsed.operatesHorsAbidjan }
          : {}),
        ...(parsed.abidjanTariffId !== undefined
          ? { abidjanTariffId: parsed.abidjanTariffId }
          : {}),
        ...(parsed.horsAbidjanTariffId !== undefined
          ? { horsAbidjanTariffId: parsed.horsAbidjanTariffId }
          : {}),
        ...(parsed.pricePerDayAbidjan !== undefined
          ? { pricePerDayAbidjan: parsed.pricePerDayAbidjan }
          : {}),
        ...(parsed.pricePerDayHorsAbidjan !== undefined
          ? { pricePerDayHorsAbidjan: parsed.pricePerDayHorsAbidjan }
          : {}),
        ...(gallery
          ? {
              imageUrl: gallery[0],
              imageUrls: gallery,
              panorama360Urls: buildPanorama360FromGallery(gallery),
              interiorTourUrl: gallery[0],
            }
          : {}),
        ...(specs ? { specs } : {}),
      },
    });

    if (parsed.status && parsed.status !== existing.status) {
      await recordVehicleHistory({
        vehicleId: id,
        type: "status_change",
        title: `Statut : ${existing.status} → ${parsed.status}`,
        mileage: vehicle.mileage,
      });
    }

    if (parsed.mileage !== undefined && parsed.mileage !== existing.mileage) {
      await recordVehicleHistory({
        vehicleId: id,
        type: "mileage",
        title: "Mise à jour kilométrage",
        description: `${existing.mileage.toLocaleString("fr-FR")} → ${parsed.mileage.toLocaleString("fr-FR")} km`,
        mileage: parsed.mileage,
      });
    }

    if (identityChanged) {
      await recordVehicleHistory({
        vehicleId: id,
        type: "note",
        title: "Fiche véhicule mise à jour",
        description: `${existing.brand} ${existing.model} → ${brand} ${model}`,
        mileage: vehicle.mileage,
      });
    }

    if (publish && !existing.ownerId) {
      await publishAdminFleetVehicle(id);
    }

    return NextResponse.json({
      id: vehicle.id,
      label: `${vehicle.brand} ${vehicle.model}`,
      status: vehicle.status,
      mileage: vehicle.mileage,
      fuelLevel: vehicle.fuelLevel,
      pricePerDay: vehicle.pricePerDay,
    });
  } catch {
    return NextResponse.json({ error: "Mise à jour impossible" }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const result = await deleteAdminVehicle(id);
    if (!("ok" in result)) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Suppression impossible" }, { status: 403 });
  }
}
