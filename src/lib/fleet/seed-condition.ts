import {
  CleanlinessLevel,
  PrismaClient,
  VehicleDamageSeverity,
  VehicleDamageStatus,
} from "@prisma/client";
import { serviceIntervalKm } from "@/lib/fleet/condition";

const CLEANLINESS_ROTATION: CleanlinessLevel[] = [
  CleanlinessLevel.excellent,
  CleanlinessLevel.bon,
  CleanlinessLevel.bon,
  CleanlinessLevel.moyen,
  CleanlinessLevel.a_revoir,
];

export async function seedVehicleConditionData(prisma: PrismaClient) {
  const vehicles = await prisma.vehicle.findMany({ orderBy: { licensePlate: "asc" } });

  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i]!;
    const interval = serviceIntervalKm(v.category);
    const cleanliness = CLEANLINESS_ROTATION[i % CLEANLINESS_ROTATION.length]!;
    const overdue = i % 7 === 0;

    await prisma.vehicle.update({
      where: { id: v.id },
      data: {
        cleanliness,
        cleanlinessNote:
          cleanliness === CleanlinessLevel.a_revoir
            ? "Nettoyage approfondi requis avant prochaine location."
            : cleanliness === CleanlinessLevel.excellent
              ? "Intérieur et extérieur récemment détaillés."
              : null,
        cleanlinessUpdatedAt: new Date(),
        fuelUpdatedAt: new Date(),
        lastServiceKm: Math.max(0, v.mileage - interval + 2000),
        lastServiceAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000),
        nextServiceKm: overdue ? v.mileage - 500 : v.mileage + interval - 3000,
      },
    });
  }

  const damageCount = await prisma.vehicleDamage.count();
  if (damageCount === 0 && vehicles.length >= 2) {
    const targets = [vehicles[0]!, vehicles[3] ?? vehicles[1]!];
    for (const v of targets) {
      await prisma.vehicleDamage.create({
        data: {
          vehicleId: v.id,
          title: "Rayure portière avant droite",
          description: "Rayure superficielle ~8 cm, peinture d'origine.",
          location: "Portière avant droite",
          severity: VehicleDamageSeverity.leger,
          status: VehicleDamageStatus.signale,
          photoUrls: [],
        },
      });
    }
    if (vehicles[1]) {
      await prisma.vehicleDamage.create({
        data: {
          vehicleId: vehicles[1].id,
          title: "Enjoliveur arrière",
          description: "Enjoliveur éraflé, pièce commandée.",
          location: "Roue arrière gauche",
          severity: VehicleDamageSeverity.modere,
          status: VehicleDamageStatus.en_reparation,
          photoUrls: [],
        },
      });
    }
  }
}
