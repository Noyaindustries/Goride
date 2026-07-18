import { VehicleListingStatus, VehicleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordVehicleHistory } from "@/lib/fleet/history";
import {
  buildDefaultSpecs,
  buildPanorama360FromGallery,
  defaultInteriorHotspots,
} from "@/lib/fleet/vehicle-specs";
import { resolveVehicleImageGallery } from "@/lib/vehicle-images";
import type { HostVehicleInput } from "@/lib/host/vehicle-listing";
import { persistListingStatusForSearch } from "@/lib/fleet/listing-status";
import { HOST_DEFAULT_VEHICLE_STATUS } from "@/lib/host/vehicle-listing";

export async function createHostVehicle(ownerId: string, input: HostVehicleInput) {
  const plateTaken = await prisma.vehicle.findUnique({
    where: { licensePlate: input.licensePlate },
  });
  if (plateTaken) throw new Error("Cette immatriculation est déjà enregistrée.");

  const gallery = resolveVehicleImageGallery(input.brand, input.model, input.category);
  const specs = buildDefaultSpecs({
    brand: input.brand,
    model: input.model,
    year: input.year,
    category: input.category,
    fuelType: input.fuelType,
    transmission: input.transmission,
    seats: input.seats,
  });

  const vehicle = await prisma.vehicle.create({
    data: {
      ownerId,
      city: input.city,
      brand: input.brand,
      model: input.model,
      year: input.year,
      category: input.category,
      transmission: input.transmission,
      fuelType: input.fuelType,
      seats: input.seats,
      doors: input.doors,
      pricePerDay: input.pricePerDay,
      mileage: input.mileage,
      fuelLevel: input.fuelLevel,
      licensePlate: input.licensePlate,
      color: input.color,
      features: [],
      status: HOST_DEFAULT_VEHICLE_STATUS,
      listingStatus: VehicleListingStatus.brouillon,
      imageUrl: gallery[0],
      imageUrls: gallery,
      panorama360Urls: buildPanorama360FromGallery(gallery),
      interiorTourUrl: gallery[0],
      interiorHotspots: defaultInteriorHotspots(),
      specs,
      description:
        input.description ??
        `${input.brand} ${input.model} — proposé par un particulier sur GoRide.`,
    },
  });

  await recordVehicleHistory({
    vehicleId: vehicle.id,
    type: "note",
    title: "Annonce créée",
    description: "Véhicule déposé par un hôte particulier.",
    mileage: vehicle.mileage,
  });

  return vehicle;
}

export async function submitHostListing(ownerId: string, vehicleId: string) {
  const vehicle = await prisma.vehicle.findFirst({
    where: { id: vehicleId, ownerId },
  });
  if (!vehicle) throw new Error("Véhicule introuvable.");
  if (
    vehicle.listingStatus !== VehicleListingStatus.brouillon &&
    vehicle.listingStatus !== VehicleListingStatus.refuse
  ) {
    throw new Error("Cette annonce ne peut pas être soumise.");
  }

  return prisma.vehicle.update({
    where: { id: vehicleId },
    data: {
      listingStatus: VehicleListingStatus.en_attente,
      submittedAt: new Date(),
      listingNote: null,
    },
  });
}

export async function retireHostListing(ownerId: string, vehicleId: string) {
  const vehicle = await prisma.vehicle.findFirst({
    where: { id: vehicleId, ownerId },
  });
  if (!vehicle) throw new Error("Véhicule introuvable.");

  return prisma.vehicle.update({
    where: { id: vehicleId },
    data: {
      listingStatus: VehicleListingStatus.retire,
      status: VehicleStatus.hors_service,
    },
  });
}

export async function approveHostListing(vehicleId: string, approve: boolean, note?: string) {
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!vehicle?.ownerId) throw new Error("Annonce hôte introuvable.");

  if (approve) {
    const updated = await prisma.vehicle.update({
      where: { id: vehicleId },
      data: {
        listingStatus: VehicleListingStatus.publie,
        status: VehicleStatus.disponible,
        publishedAt: new Date(),
        listingNote: null,
      },
    });
    await persistListingStatusForSearch(vehicleId, VehicleListingStatus.publie, {
      publishedAt: updated.publishedAt ?? new Date(),
      status: VehicleStatus.disponible,
    });
    return updated;
  }

  return prisma.vehicle.update({
    where: { id: vehicleId },
    data: {
      listingStatus: VehicleListingStatus.refuse,
      listingNote: note?.slice(0, 500) ?? "Annonce non conforme aux critères GoRide.",
      status: VehicleStatus.hors_service,
    },
  });
}
