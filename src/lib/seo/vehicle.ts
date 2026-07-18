import { VehicleStatus } from "@prisma/client";
import { formatCategory, formatPrice } from "@/lib/format";
import { publicCatalogVehicleWhere } from "@/lib/fleet/listing-status";
import { prisma } from "@/lib/prisma";
import { buildSeoMetadata } from "@/lib/seo/site";
import { isObjectId } from "@/lib/security/object-id";
import { resolveVehicleImageUrl } from "@/lib/vehicle-images";

export type VehicleSeoSnapshot = {
  id: string;
  name: string;
  description: string;
  image: string;
  price: number;
  currency: string;
  brand: string;
  model: string;
  category: string;
  city: string;
  available: boolean;
  updatedAt: Date;
};

export async function getVehicleSeoSnapshot(id: string): Promise<VehicleSeoSnapshot | null> {
  if (!isObjectId(id)) return null;

  const vehicle = await prisma.vehicle.findFirst({
    where: publicCatalogVehicleWhere({ id }),
    select: {
      id: true,
      brand: true,
      model: true,
      year: true,
      category: true,
      city: true,
      description: true,
      imageUrl: true,
      pricePerDay: true,
      currency: true,
      status: true,
      updatedAt: true,
    },
  });

  if (!vehicle) return null;

  const name = `${vehicle.brand} ${vehicle.model} ${vehicle.year}`;
  const category = formatCategory(vehicle.category);
  const price = formatPrice(vehicle.pricePerDay, vehicle.currency);

  return {
    id: vehicle.id,
    name,
    description:
      vehicle.description ??
      `Louez ${name} à ${vehicle.city}. Catégorie ${category}, tarif à partir de ${price}, réservation en ligne sécurisée avec GoRide.`,
    image: resolveVehicleImageUrl(
      vehicle.brand,
      vehicle.model,
      vehicle.category,
      vehicle.imageUrl,
    ),
    price: vehicle.pricePerDay,
    currency: vehicle.currency,
    brand: vehicle.brand,
    model: vehicle.model,
    category,
    city: vehicle.city,
    available: vehicle.status === VehicleStatus.disponible,
    updatedAt: vehicle.updatedAt,
  };
}

export function buildVehicleSeoMetadata(vehicle: VehicleSeoSnapshot | null) {
  if (!vehicle) {
    return buildSeoMetadata({
      title: "Véhicule introuvable",
      description: "Ce véhicule n'est pas disponible dans le catalogue public GoRide.",
      path: "/vehicules",
      noIndex: true,
    });
  }

  return buildSeoMetadata({
    title: `${vehicle.name} à louer à ${vehicle.city}`,
    description: vehicle.description,
    path: `/vehicules/${vehicle.id}`,
    image: vehicle.image,
  });
}
