import { VehicleListingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { AgencyPickupRecord } from "@/lib/booking-options";

export async function listAgencyPickupLocations(): Promise<AgencyPickupRecord[]> {
  const vehicles = await prisma.vehicle.findMany({
    where: { listingStatus: VehicleListingStatus.publie },
    select: {
      id: true,
      city: true,
      address: true,
      latitude: true,
      longitude: true,
      pickupPhone: true,
    },
    orderBy: [{ city: "asc" }, { address: "asc" }],
  });

  const seen = new Set<string>();
  const pickups: AgencyPickupRecord[] = [];

  for (const v of vehicles) {
    const key = `${v.city}|${v.address}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pickups.push({
      id: v.id,
      name: v.address ? `GoRide — ${v.city}` : `GoRide — ${v.city}`,
      city: v.city,
      address: v.address,
      latitude: v.latitude ?? 0,
      longitude: v.longitude ?? 0,
      phone: v.pickupPhone,
    });
  }

  return pickups;
}
