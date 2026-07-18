import { resolveAgencyCoordinates } from "@/lib/admin/agency-coords";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/security/audit";
import { createSecurityAlert } from "@/lib/security/alerts";

const EARTH_RADIUS_KM = 6371;

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export async function ensureDefaultGeofenceZones(): Promise<void> {
  const count = await prisma.geofenceZone.count();
  if (count > 0) return;

  const cities = await prisma.vehicle.findMany({
    select: { city: true },
    distinct: ["city"],
    take: 20,
  });
  for (const { city } of cities) {
    const hub = resolveAgencyCoordinates(city);
    await prisma.geofenceZone.create({
      data: {
        name: `Zone ${city}`,
        centerLat: hub.latitude,
        centerLng: hub.longitude,
        radiusKm: 80,
      },
    });
  }
}

export async function checkGeofence(input: {
  userId: string;
  latitude: number;
  longitude: number;
  bookingId?: string;
}): Promise<{ inside: boolean; zoneName?: string; distanceKm?: number; alertCreated?: boolean }> {
  await ensureDefaultGeofenceZones();
  const zones = await prisma.geofenceZone.findMany({ where: { isActive: true } });

  let nearest: { name: string; distanceKm: number } | null = null;
  for (const zone of zones) {
    const distanceKm = haversineKm(input.latitude, input.longitude, zone.centerLat, zone.centerLng);
    if (!nearest || distanceKm < nearest.distanceKm) {
      nearest = { name: zone.name, distanceKm };
    }
    if (distanceKm <= zone.radiusKm) {
      return { inside: true, zoneName: zone.name, distanceKm };
    }
  }

  const activeBooking = input.bookingId
    ? await prisma.booking.findFirst({
        where: { id: input.bookingId, userId: input.userId, status: "en_cours" },
      })
    : await prisma.booking.findFirst({
        where: { userId: input.userId, status: "en_cours" },
      });

  if (activeBooking && nearest) {
    const recent = await prisma.securityAlert.findFirst({
      where: {
        userId: input.userId,
        type: "geofence",
        createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) },
      },
    });
    if (recent) {
      return { inside: false, zoneName: nearest.name, distanceKm: nearest.distanceKm, alertCreated: false };
    }

    await createSecurityAlert({
      userId: input.userId,
      type: "geofence",
      severity: "high",
      title: "Sortie de zone autorisée",
      message: `Véhicule hors zone « ${nearest.name} » (${Math.round(nearest.distanceKm)} km).`,
      latitude: input.latitude,
      longitude: input.longitude,
      metadata: { bookingId: activeBooking.id, distanceKm: nearest.distanceKm },
    });
    await writeAuditLog({
      userId: input.userId,
      action: "geofence_breach",
      resource: "booking",
      resourceId: activeBooking.id,
      metadata: { latitude: input.latitude, longitude: input.longitude, zone: nearest.name },
      success: false,
    });
    return {
      inside: false,
      zoneName: nearest.name,
      distanceKm: nearest.distanceKm,
      alertCreated: true,
    };
  }

  return { inside: false, zoneName: nearest?.name, distanceKm: nearest?.distanceKm, alertCreated: false };
}
