import { FuelType, ParkingZoneType, PrismaClient, VehicleStatus } from "@prisma/client";
import { GORIDE_CITIES } from "@/lib/platform/cities";
import { resolveAgencyCoordinates } from "@/lib/admin/agency-coords";

const CITY_HUBS = GORIDE_CITIES.map((city) => ({
  city,
  ...resolveAgencyCoordinates(city),
}));

export async function ensureParkingZones(prisma: PrismaClient) {
  const count = await prisma.parkingZone.count();
  if (count > 0) return;

  for (const hub of CITY_HUBS) {
    await prisma.parkingZone.create({
      data: {
        name: `Stationnement ${hub.city}`,
        city: hub.city,
        type: ParkingZoneType.stationnement,
        centerLat: hub.latitude,
        centerLng: hub.longitude,
        radiusKm: 2.5,
      },
    });
    await prisma.parkingZone.create({
      data: {
        name: `Free-floating ${hub.city}`,
        city: hub.city,
        type: ParkingZoneType.free_floating,
        centerLat: hub.latitude,
        centerLng: hub.longitude,
        radiusKm: 25,
      },
    });
    await prisma.parkingZone.create({
      data: {
        name: `Point GoRide ${hub.city}`,
        city: hub.city,
        type: ParkingZoneType.agence,
        centerLat: hub.latitude,
        centerLng: hub.longitude,
        radiusKm: 0.4,
      },
    });
  }
}

export async function ensureChargingStations(prisma: PrismaClient) {
  const count = await prisma.chargingStation.count();
  if (count > 0) return;

  for (const hub of CITY_HUBS) {
    await prisma.chargingStation.create({
      data: {
        name: `Recharge GoRide ${hub.city}`,
        city: hub.city,
        address: `GoRide ${hub.city}`,
        latitude: hub.latitude + 0.006,
        longitude: hub.longitude + 0.004,
        powerKw: 150,
        connectorTypes: ["CCS2", "Type 2"],
        availableSlots: 3,
        totalSlots: 4,
      },
    });
  }
}

export function initialVehicleCoords(
  hubLat: number,
  hubLng: number,
  licensePlate: string,
): { latitude: number; longitude: number; heading: number } {
  let hash = 0;
  for (let i = 0; i < licensePlate.length; i++) hash += licensePlate.charCodeAt(i);
  const angle = ((hash % 360) * Math.PI) / 180;
  const km = 0.8 + (hash % 5) * 0.3;
  const dLat = (km / 111) * Math.cos(angle);
  const dLng = (km / (111 * Math.cos((hubLat * Math.PI) / 180))) * Math.sin(angle);
  return {
    latitude: hubLat + dLat,
    longitude: hubLng + dLng,
    heading: hash % 360,
  };
}

export async function seedVehicleLocations(prisma: PrismaClient) {
  const vehicles = await prisma.vehicle.findMany();
  for (const v of vehicles) {
    if (v.latitude != null && v.longitude != null) continue;
    const hub = CITY_HUBS.find((h) => h.city === v.city) ?? CITY_HUBS[0];
    const coords = initialVehicleCoords(hub.latitude, hub.longitude, v.licensePlate);
    await prisma.vehicle.update({
      where: { id: v.id },
      data: {
        ...coords,
        locationUpdatedAt: new Date(),
        ...(v.fuelType === FuelType.electrique && v.status === VehicleStatus.disponible
          ? { fuelLevel: Math.min(95, v.fuelLevel) }
          : {}),
      },
    });
  }
}
