import { VehicleStatus, type Vehicle } from "@prisma/client";
import { getOverlappingVehicleIds, parseFleetDateRange } from "@/lib/fleet/availability";
import { computeLiveFuelLevel, computeLiveMileage } from "@/lib/fleet/condition";
import { haversineKm, isInsideCircle, simulatedLiveOffset } from "@/lib/fleet/geo";
import { resolveAgencyCoordinates } from "@/lib/admin/agency-coords";
import { prisma } from "@/lib/prisma";

export type FleetMapVehicle = {
  id: string;
  label: string;
  brand: string;
  model: string;
  category: string;
  fuelType: string;
  status: string;
  available: boolean;
  latitude: number;
  longitude: number;
  heading: number;
  fuelLevel: number;
  mileage: number;
  agencyCity: string;
  pricePerDay: number;
  currency: string;
  locationUpdatedAt: string | null;
  liveGps: boolean;
};

export type FleetMapParkingZone = {
  id: string;
  name: string;
  city: string;
  type: string;
  centerLat: number;
  centerLng: number;
  radiusKm: number;
};

export type FleetMapChargingStation = {
  id: string;
  name: string;
  city: string;
  address: string | null;
  latitude: number;
  longitude: number;
  powerKw: number;
  connectorTypes: string[];
  availableSlots: number;
  totalSlots: number;
};

function vehicleHeading(vehicleId: string, at = Date.now()): number {
  let hash = 0;
  for (let i = 0; i < vehicleId.length; i++) hash = (hash + vehicleId.charCodeAt(i)) % 360;
  return (hash + Math.floor(at / 60_000) * 7) % 360;
}

export function resolveVehicleMapPosition(
  vehicle: Pick<
    Vehicle,
    "id" | "status" | "latitude" | "longitude" | "heading" | "locationUpdatedAt"
  >,
  agencyLat: number,
  agencyLng: number,
  at = Date.now(),
): { latitude: number; longitude: number; heading: number; liveGps: boolean } {
  const baseLat = vehicle.latitude ?? agencyLat;
  const baseLng = vehicle.longitude ?? agencyLng;

  if (vehicle.status === VehicleStatus.en_location) {
    const { dLat, dLng } = simulatedLiveOffset(vehicle.id, at);
    return {
      latitude: baseLat + dLat,
      longitude: baseLng + dLng,
      heading: vehicle.heading ?? vehicleHeading(vehicle.id, at),
      liveGps: true,
    };
  }

  return {
    latitude: baseLat,
    longitude: baseLng,
    heading: vehicle.heading ?? 0,
    liveGps: Boolean(vehicle.locationUpdatedAt && vehicle.status === VehicleStatus.disponible),
  };
}

export async function updateVehicleGps(
  vehicleId: string,
  latitude: number,
  longitude: number,
  heading?: number,
) {
  return prisma.vehicle.update({
    where: { id: vehicleId },
    data: {
      latitude,
      longitude,
      heading: heading ?? undefined,
      locationUpdatedAt: new Date(),
    },
  });
}

export async function syncActiveRentalVehicleGps(
  userId: string,
  latitude: number,
  longitude: number,
) {
  const booking = await prisma.booking.findFirst({
    where: { userId, status: "en_cours" },
    select: { vehicleId: true },
  });
  if (!booking) return;
  await updateVehicleGps(booking.vehicleId, latitude, longitude);
}

export async function buildFleetMapPayload(options?: {
  city?: string | null;
  category?: string | null;
  start?: string | null;
  end?: string | null;
}) {
  const dateRange = parseFleetDateRange(options?.start ?? null, options?.end ?? null);
  const now = Date.now();

  const [vehicles, parkingZones, chargingStations] = await Promise.all([
    prisma.vehicle.findMany({
      where: {
        ...(options?.city ? { city: options.city } : {}),
        ...(options?.category ? { category: options.category as Vehicle["category"] } : {}),
        status: { notIn: [VehicleStatus.hors_service] },
      },
    }),
    prisma.parkingZone.findMany({ where: { isActive: true } }),
    prisma.chargingStation.findMany({ where: { isActive: true } }),
  ]);

  let overlap = new Set<string>();
  if (dateRange) {
    overlap = await getOverlappingVehicleIds(
      vehicles.map((v) => v.id),
      dateRange.start,
      dateRange.end,
    );
  }

  const fleetVehicles: FleetMapVehicle[] = vehicles.map((v) => {
    const hub = resolveAgencyCoordinates(v.city, v.latitude, v.longitude);
    const pos = resolveVehicleMapPosition(v, hub.latitude, hub.longitude, now);
    const fuel = computeLiveFuelLevel(v, now);
    const odo = computeLiveMileage(v, now);
    const available =
      v.status === VehicleStatus.disponible && (!dateRange || !overlap.has(v.id));
    return {
      id: v.id,
      label: `${v.brand} ${v.model}`,
      brand: v.brand,
      model: v.model,
      category: v.category,
      fuelType: v.fuelType,
      status: v.status,
      available,
      latitude: pos.latitude,
      longitude: pos.longitude,
      heading: pos.heading,
      fuelLevel: fuel.level,
      mileage: odo.mileage,
      agencyCity: v.city,
      pricePerDay: v.pricePerDay,
      currency: v.currency,
      locationUpdatedAt: v.locationUpdatedAt?.toISOString() ?? null,
      liveGps: pos.liveGps,
    };
  });

  const freeFloatingCities = [
    ...new Set(
      parkingZones.filter((z) => z.type === "free_floating").map((z) => z.city),
    ),
  ];

  return {
    refreshedAt: new Date(now).toISOString(),
    freeFloatingEnabled: freeFloatingCities.length > 0,
    freeFloatingCities,
    vehicles: fleetVehicles,
    parkingZones: parkingZones.map((z) => ({
      id: z.id,
      name: z.name,
      city: z.city,
      type: z.type,
      centerLat: z.centerLat,
      centerLng: z.centerLng,
      radiusKm: z.radiusKm,
    })),
    chargingStations: chargingStations.map((s) => ({
      id: s.id,
      name: s.name,
      city: s.city,
      address: s.address,
      latitude: s.latitude,
      longitude: s.longitude,
      powerKw: s.powerKw,
      connectorTypes: s.connectorTypes,
      availableSlots: s.availableSlots,
      totalSlots: s.totalSlots,
    })),
    stats: {
      total: fleetVehicles.length,
      available: fleetVehicles.filter((v) => v.available).length,
      enLocation: fleetVehicles.filter((v) => v.status === "en_location").length,
      chargingStations: chargingStations.length,
    },
  };
}

export function checkParkingAtPoint(
  lat: number,
  lng: number,
  zones: FleetMapParkingZone[],
): { canPark: boolean; canDropFreeFloating: boolean; zoneName?: string } {
  let canPark = false;
  let canDropFreeFloating = false;
  let zoneName: string | undefined;

  for (const zone of zones) {
    if (!isInsideCircle(lat, lng, zone.centerLat, zone.centerLng, zone.radiusKm)) continue;
    if (zone.type === "free_floating") {
      canDropFreeFloating = true;
      zoneName = zone.name;
    }
    if (zone.type === "stationnement" || zone.type === "agence") {
      canPark = true;
      zoneName = zone.name;
    }
  }

  return { canPark, canDropFreeFloating, zoneName };
}

export function nearestChargingStation(
  lat: number,
  lng: number,
  stations: FleetMapChargingStation[],
): { station: FleetMapChargingStation; distanceKm: number } | null {
  let best: { station: FleetMapChargingStation; distanceKm: number } | null = null;
  for (const s of stations) {
    const distanceKm = haversineKm(lat, lng, s.latitude, s.longitude);
    if (!best || distanceKm < best.distanceKm) {
      best = { station: s, distanceKm };
    }
  }
  return best;
}
