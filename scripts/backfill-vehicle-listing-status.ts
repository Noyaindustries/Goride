/**
 * Réécrit Vehicle.listingStatus via Prisma pour que les filtres enum MongoDB fonctionnent.
 * Sans ce backfill, findMany renvoie "publie" à la lecture mais where: { listingStatus: publie } = 0 ligne.
 */
import { PrismaClient, VehicleListingStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const before = await prisma.vehicle.count({
    where: { listingStatus: VehicleListingStatus.publie },
  });
  const vehicles = await prisma.vehicle.findMany({ select: { id: true, listingStatus: true } });
  console.log(`Véhicules: ${vehicles.length}, filtre publie avant: ${before}`);

  for (const vehicle of vehicles) {
    await prisma.vehicle.update({
      where: { id: vehicle.id },
      data: { listingStatus: vehicle.listingStatus },
    });
  }

  const after = await prisma.vehicle.count({
    where: { listingStatus: VehicleListingStatus.publie },
  });
  console.log(`filtre publie après: ${after}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
