import { prisma } from "@/lib/prisma";
import { publicCatalogVehicleWhere } from "@/lib/fleet/listing-status";
import { isObjectId } from "@/lib/security/object-id";

export async function isPublicCatalogVehicle(vehicleId: string): Promise<boolean> {
  if (!isObjectId(vehicleId)) return false;

  const vehicle = await prisma.vehicle.findFirst({
    where: publicCatalogVehicleWhere({ id: vehicleId }),
    select: { id: true },
  });
  return !!vehicle;
}

/** Vérifie que le chemin relatif photo dommage appartient à un véhicule du catalogue public. */
export async function isPublicDamagePhotoPath(relative: string): Promise<boolean> {
  const vehicleId = relative.replace(/\\/g, "/").split("/").filter(Boolean)[0];
  if (!vehicleId) return false;
  return isPublicCatalogVehicle(vehicleId);
}
