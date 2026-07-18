import type { Vehicle } from "@prisma/client";
import { normalizeVehicleRentalType } from "@/lib/fleet/vehicle-pricing";
import {
  getVehicleImageUrl,
  resolveVehicleImageGallery,
  resolveVehicleImageUrl,
} from "@/lib/vehicle-images";
import {
  buildDefaultSpecs,
  defaultInteriorHotspots,
  type InteriorHotspot,
  type VehicleTechnicalSpecs,
} from "@/lib/fleet/vehicle-specs";
import { serializeVehicleZoneFields } from "@/lib/fleet/vehicle-zone-pricing";

export function parseVehicleSpecs(raw: unknown, fallback: VehicleTechnicalSpecs): VehicleTechnicalSpecs {
  if (!raw || typeof raw !== "object") return fallback;
  return { ...fallback, ...(raw as VehicleTechnicalSpecs) };
}

export function parseInteriorHotspots(raw: unknown): InteriorHotspot[] {
  if (!Array.isArray(raw)) return defaultInteriorHotspots();
  return raw.filter(
    (h): h is InteriorHotspot =>
      typeof h === "object" &&
      h !== null &&
      typeof (h as InteriorHotspot).id === "string" &&
      typeof (h as InteriorHotspot).label === "string",
  );
}

export function serializeVehicleMedia(vehicle: Vehicle) {
  const gallery = resolveVehicleImageGallery(
    vehicle.brand,
    vehicle.model,
    vehicle.category,
    vehicle.imageUrl,
    vehicle.imageUrls ?? undefined,
  );
  const storedPanorama = vehicle.panorama360Urls ?? [];
  const panorama360Urls =
    storedPanorama.length > 0 ? storedPanorama : gallery.slice(0, 8);
  const interiorTourUrl =
    vehicle.interiorTourUrl ?? gallery[Math.min(1, gallery.length - 1)] ?? gallery[0] ?? null;

  return { gallery, panorama360Urls, interiorTourUrl };
}

export function serializeVehicleListItem(
  vehicle: Vehicle,
  options?: { availableForDates?: boolean },
) {
  const { gallery } = serializeVehicleMedia(vehicle);
  return {
    id: vehicle.id,
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    category: vehicle.category,
    transmission: vehicle.transmission,
    fuelType: vehicle.fuelType,
    seats: vehicle.seats,
    doors: vehicle.doors,
    pricePerDay: vehicle.pricePerDay,
    defaultRentalType: normalizeVehicleRentalType(vehicle.defaultRentalType),
    currency: vehicle.currency,
    status: vehicle.status,
    fuelLevel: vehicle.fuelLevel,
    mileage: vehicle.mileage,
    imageUrl: resolveVehicleImageUrl(
      vehicle.brand,
      vehicle.model,
      vehicle.category,
      vehicle.imageUrl,
    ),
    imageUrls: gallery,
    features: vehicle.features ?? [],
    city: vehicle.city,
    agencyCity: vehicle.city,
    agencyName: "GoRide",
    availableForDates: options?.availableForDates,
    has360: (vehicle.panorama360Urls?.length ?? 0) > 0 || gallery.length > 1,
    hasInteriorTour: Boolean(vehicle.interiorTourUrl ?? gallery[0]),
    ...serializeVehicleZoneFields(vehicle),
  };
}

export function serializeVehicleDetail(vehicle: Vehicle) {
  const fallbackSpecs = buildDefaultSpecs({
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    category: vehicle.category,
    fuelType: vehicle.fuelType,
    transmission: vehicle.transmission,
    seats: vehicle.seats,
  });
  const specs = parseVehicleSpecs(vehicle.specs, fallbackSpecs);
  const { gallery, panorama360Urls, interiorTourUrl } = serializeVehicleMedia(vehicle);

  return {
    id: vehicle.id,
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    category: vehicle.category,
    transmission: vehicle.transmission,
    fuelType: vehicle.fuelType,
    seats: vehicle.seats,
    doors: vehicle.doors,
    pricePerDay: vehicle.pricePerDay,
    defaultRentalType: normalizeVehicleRentalType(vehicle.defaultRentalType),
    currency: vehicle.currency,
    status: vehicle.status,
    mileage: vehicle.mileage,
    fuelLevel: vehicle.fuelLevel,
    description: vehicle.description,
    color: vehicle.color,
    imageUrl: resolveVehicleImageUrl(
      vehicle.brand,
      vehicle.model,
      vehicle.category,
      vehicle.imageUrl,
    ),
    images: gallery,
    panorama360Urls,
    interiorTourUrl,
    interiorHotspots: parseInteriorHotspots(vehicle.interiorHotspots),
    specs,
    features: vehicle.features ?? [],
    createdAt: vehicle.createdAt.toISOString(),
    updatedAt: vehicle.updatedAt.toISOString(),
    city: vehicle.city,
    location: {
      city: vehicle.city,
      address: vehicle.address,
      phone: vehicle.pickupPhone,
      latitude: vehicle.latitude,
      longitude: vehicle.longitude,
    },
    agency: {
      name: "GoRide",
      city: vehicle.city,
      address: vehicle.address,
      latitude: vehicle.latitude ?? 0,
      longitude: vehicle.longitude ?? 0,
      phone: vehicle.pickupPhone,
    },
    ...serializeVehicleZoneFields(vehicle),
  };
}
