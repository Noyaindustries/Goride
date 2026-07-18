import { VehicleListingStatus, VehicleStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** Critères d’affichage catalogue / accueil (véhicules visibles par le public). */
export function publicCatalogVehicleWhere(
  extra?: Prisma.VehicleWhereInput,
  options?: { requireDisponible?: boolean },
): Prisma.VehicleWhereInput {
  const requireDisponible = options?.requireDisponible ?? true;
  return {
    listingStatus: VehicleListingStatus.publie,
    ...(requireDisponible ? { status: VehicleStatus.disponible } : {}),
    ...extra,
  };
}

/**
 * Réécrit listingStatus via Prisma pour que le filtre enum MongoDB fonctionne.
 * (Véhicules lus comme « publie » mais absents des requêtes filtrées.)
 */
export async function persistListingStatusForSearch(
  vehicleId: string,
  listingStatus: VehicleListingStatus,
  extra?: { publishedAt?: Date; status?: VehicleStatus },
): Promise<void> {
  await prisma.vehicle.update({
    where: { id: vehicleId },
    data: {
      listingStatus,
      ...(extra?.publishedAt ? { publishedAt: extra.publishedAt } : {}),
      ...(extra?.status ? { status: extra.status } : {}),
    },
  });
}

/** Publication immédiate d’un véhicule créé ou validé par l’admin (flotte GoRide). */
export async function publishAdminFleetVehicle(vehicleId: string): Promise<void> {
  await persistListingStatusForSearch(vehicleId, VehicleListingStatus.publie, {
    publishedAt: new Date(),
    status: VehicleStatus.disponible,
  });
}
