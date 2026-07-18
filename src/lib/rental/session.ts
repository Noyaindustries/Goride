import { BookingStatus, type Vehicle } from "@prisma/client";
import { resolveVehicleMapPosition } from "@/lib/fleet/map-data";
import { computeLiveFuelLevel, computeLiveMileage } from "@/lib/fleet/condition";
import { buildRentalAlerts } from "@/lib/rental/alerts";
import { fetchDrivingRoute, type NavigationRoute } from "@/lib/rental/navigation";
import { isRentalAssistEnabled } from "@/lib/rental/config";
import { isRoadsidePackageSubscribed } from "@/lib/roadside-assistance/catalog";
import { normalizeRoadsideAssistanceSelection } from "@/lib/roadside-assistance/pricing";
import { resolveAgencyCoordinates } from "@/lib/admin/agency-coords";
import { prisma } from "@/lib/prisma";

export type ActiveRentalSession = {
  enabled: boolean;
  bookingId: string;
  vehicle: {
    id: string;
    label: string;
    brand: string;
    model: string;
    licensePlate: string;
    fuelType: string;
    imageUrl: string | null;
  };
  agency: { name: string; city: string; latitude: number; longitude: number };
  position: {
    latitude: number;
    longitude: number;
    heading: number;
    liveGps: boolean;
    updatedAt: string | null;
  };
  remoteLocked: boolean;
  fuel: {
    level: number;
    label: string;
    live: boolean;
    atPickup: number | null;
  };
  mileage: { value: number; live: boolean };
  navigation: NavigationRoute | null;
  endDate: string;
  roadsideAssistance: {
    subscribed: boolean;
  };
};

export async function findActiveRentalBooking(userId: string, bookingId?: string) {
  return prisma.booking.findFirst({
    where: {
      userId,
      status: BookingStatus.en_cours,
      ...(bookingId ? { id: bookingId } : {}),
    },
    include: {
      vehicle: true,
      checkin: true,
    },
  });
}

export async function buildActiveRentalSession(
  userId: string,
  bookingId?: string,
): Promise<ActiveRentalSession | null> {
  const booking = await findActiveRentalBooking(userId, bookingId);
  if (!booking) return null;

  const now = Date.now();
  const v = booking.vehicle;
  const hub = resolveAgencyCoordinates(v.city, v.latitude, v.longitude);
  const pos = resolveVehicleMapPosition(v, hub.latitude, hub.longitude, now);
  const fuel = computeLiveFuelLevel(v, now);
  const mileage = computeLiveMileage(v, now);

  let navigation: NavigationRoute | null = null;
  if (
    booking.navDestinationLat != null &&
    booking.navDestinationLng != null &&
    booking.navDestinationLabel
  ) {
    navigation = await fetchDrivingRoute(
      { latitude: pos.latitude, longitude: pos.longitude },
      {
        latitude: booking.navDestinationLat,
        longitude: booking.navDestinationLng,
        label: booking.navDestinationLabel,
      },
    );
  }

  return {
    enabled: isRentalAssistEnabled(),
    bookingId: booking.id,
    vehicle: {
      id: v.id,
      label: `${v.brand} ${v.model}`,
      brand: v.brand,
      model: v.model,
      licensePlate: v.licensePlate,
      fuelType: v.fuelType,
      imageUrl: v.imageUrl,
    },
    agency: {
      name: `GoRide ${v.city}`,
      city: v.city,
      latitude: hub.latitude,
      longitude: hub.longitude,
    },
    position: {
      latitude: pos.latitude,
      longitude: pos.longitude,
      heading: pos.heading,
      liveGps: pos.liveGps,
      updatedAt: v.locationUpdatedAt?.toISOString() ?? null,
    },
    remoteLocked: booking.remoteLocked,
    fuel: {
      level: fuel.level,
      label: fuel.label,
      live: fuel.live,
      atPickup: booking.fuelAtPickup,
    },
    mileage: { value: mileage.mileage, live: mileage.live },
    navigation,
    endDate: booking.endDate.toISOString(),
    roadsideAssistance: {
      subscribed: isRoadsidePackageSubscribed(
        normalizeRoadsideAssistanceSelection(
          (booking as { selectedRoadsideAssistance?: unknown }).selectedRoadsideAssistance,
        ),
      ),
    },
  };
}

export async function setRemoteLock(userId: string, bookingId: string, locked: boolean) {
  const booking = await findActiveRentalBooking(userId, bookingId);
  if (!booking) throw new Error("Aucune location active.");

  await prisma.booking.update({
    where: { id: bookingId },
    data: { remoteLocked: locked },
  });

  if (booking.checkin) {
    await prisma.rentalCheckin.update({
      where: { bookingId },
      data: { keyUnlockedAt: locked ? null : new Date() },
    });
  }

  return { locked };
}

export async function setNavigationDestination(
  userId: string,
  bookingId: string,
  dest: { label: string; latitude: number; longitude: number },
) {
  const booking = await findActiveRentalBooking(userId, bookingId);
  if (!booking) throw new Error("Aucune location active.");

  await prisma.booking.update({
    where: { id: bookingId },
    data: {
      navDestinationLabel: dest.label,
      navDestinationLat: dest.latitude,
      navDestinationLng: dest.longitude,
    },
  });
}

export async function recordRentalTelemetry(
  userId: string,
  bookingId: string,
  latitude: number,
  longitude: number,
  geofence?: { inside: boolean; zoneName?: string },
) {
  const booking = await findActiveRentalBooking(userId, bookingId);
  if (!booking) return null;

  await prisma.booking.update({
    where: { id: bookingId },
    data: {
      rentalLastLatitude: latitude,
      rentalLastLongitude: longitude,
      rentalLastGpsAt: new Date(),
    },
  });

  await prisma.vehicle.update({
    where: { id: booking.vehicleId },
    data: {
      latitude,
      longitude,
      locationUpdatedAt: new Date(),
    },
  });

  const alerts = await buildRentalAlerts({
    latitude,
    longitude,
    vehicle: booking.vehicle,
    fuelAtPickup: booking.fuelAtPickup,
    insideGeofence: geofence?.inside,
    zoneName: geofence?.zoneName,
  });

  return alerts;
}

export async function initFuelAtPickup(bookingId: string, vehicle: Vehicle) {
  const fuel = computeLiveFuelLevel(vehicle);
  await prisma.booking.update({
    where: { id: bookingId },
    data: { fuelAtPickup: fuel.level, remoteLocked: false },
  });
}
