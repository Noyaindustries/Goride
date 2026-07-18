/**
 * Renseigne Vehicle.city (et Booking.pickupCity) pour les documents créés avant
 * la suppression du modèle Agency. Sans ce backfill, Prisma renvoie P2032 sur city null.
 */
import { PrismaClient } from "@prisma/client";
import { DEFAULT_GORIDE_CITY } from "../src/lib/platform/cities";

const prisma = new PrismaClient();

type RawDoc = {
  _id?: { $oid?: string };
  agencyId?: { $oid?: string } | string | null;
  city?: string | null;
  address?: string | null;
  pickupCity?: string | null;
  vehicleId?: { $oid?: string } | string;
};

function oidString(id: RawDoc["_id"] | RawDoc["vehicleId"] | RawDoc["agencyId"]): string | null {
  if (!id) return null;
  if (typeof id === "string") return id;
  if (typeof id === "object" && "$oid" in id && id.$oid) return id.$oid;
  return null;
}

async function loadAgencyCityById(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  try {
    const result = (await prisma.$runCommandRaw({
      find: "Agency",
      filter: {},
      projection: { city: 1 },
    })) as { cursor?: { firstBatch?: RawDoc[] } };
    for (const agency of result.cursor?.firstBatch ?? []) {
      const id = oidString(agency._id);
      const city = agency.city?.trim();
      if (id && city) map.set(id, city);
    }
    if (map.size > 0) {
      console.log(`${map.size} agence(s) legacy trouvée(s) pour le mapping ville.`);
    }
  } catch {
    console.log("Collection Agency absente — ville par défaut uniquement.");
  }
  return map;
}

async function backfillVehicles(agencyCityById: Map<string, string>) {
  const result = (await prisma.$runCommandRaw({
    find: "Vehicle",
    filter: {
      $or: [{ city: null }, { city: { $exists: false } }, { city: "" }],
    },
  })) as { cursor?: { firstBatch?: RawDoc[] } };

  const vehicles = result.cursor?.firstBatch ?? [];
  if (vehicles.length === 0) {
    console.log("Aucun véhicule sans ville.");
    return new Map<string, string>();
  }

  console.log(`${vehicles.length} véhicule(s) à mettre à jour…`);
  const vehicleCityById = new Map<string, string>();

  for (const vehicle of vehicles) {
    const id = oidString(vehicle._id);
    if (!id) continue;

    const agencyId = oidString(vehicle.agencyId);
    const city =
      agencyId && agencyCityById.has(agencyId)
        ? agencyCityById.get(agencyId)!
        : DEFAULT_GORIDE_CITY;

    const address = vehicle.address?.trim() || `GoRide ${city}`;

    await prisma.$runCommandRaw({
      update: "Vehicle",
      updates: [
        {
          q: { _id: { $oid: id } },
          u: {
            $set: { city, address },
            $unset: { agencyId: "" },
          },
        },
      ],
    });

    vehicleCityById.set(id, city);
    console.log(`  Vehicle ${id} → ${city}`);
  }

  return vehicleCityById;
}

async function backfillBookings(vehicleCityById: Map<string, string>) {
  const result = (await prisma.$runCommandRaw({
    find: "Booking",
    filter: {
      $or: [{ pickupCity: null }, { pickupCity: { $exists: false } }, { pickupCity: "" }],
    },
  })) as { cursor?: { firstBatch?: RawDoc[] } };

  const bookings = result.cursor?.firstBatch ?? [];
  if (bookings.length === 0) {
    console.log("Aucune réservation sans pickupCity.");
    return;
  }

  console.log(`${bookings.length} réservation(s) à mettre à jour…`);

  for (const booking of bookings) {
    const id = oidString(booking._id);
    const vehicleId = oidString(booking.vehicleId);
    if (!id) continue;

    const pickupCity =
      (vehicleId && vehicleCityById.get(vehicleId)) || DEFAULT_GORIDE_CITY;

    await prisma.$runCommandRaw({
      update: "Booking",
      updates: [
        {
          q: { _id: { $oid: id } },
          u: { $set: { pickupCity } },
        },
      ],
    });
    console.log(`  Booking ${id} → pickupCity ${pickupCity}`);
  }
}

async function main() {
  const agencyCityById = await loadAgencyCityById();
  const vehicleCityById = await backfillVehicles(agencyCityById);

  // Villes des véhicules déjà OK (pour pickupCity des réservations)
  const allVehicles = (await prisma.$runCommandRaw({
    find: "Vehicle",
    filter: {},
    projection: { city: 1 },
  })) as { cursor?: { firstBatch?: RawDoc[] } };

  for (const v of allVehicles.cursor?.firstBatch ?? []) {
    const id = oidString(v._id);
    const city = v.city?.trim();
    if (id && city) vehicleCityById.set(id, city);
  }

  await backfillBookings(vehicleCityById);
  console.log("Backfill ville terminé.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
