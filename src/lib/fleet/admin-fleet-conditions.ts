import { computeLiveFuelLevel, computeLiveMileage, isReminderOverdue } from "@/lib/fleet/condition";
import { prisma } from "@/lib/prisma";

export async function listAdminFleetConditions() {
  const now = Date.now();
  const vehicles = await prisma.vehicle.findMany({
    include: {
      damages: { where: { status: { not: "resolu" } } },
      maintenanceReminders: true,
    },
    orderBy: [{ status: "asc" }, { brand: "asc" }],
  });

  return vehicles.map((v) => {
    const fuel = computeLiveFuelLevel(v, now);
    const odo = computeLiveMileage(v, now);
    const overdueReminders = v.maintenanceReminders.filter(
      (r) => !r.completedAt && isReminderOverdue(r, odo.mileage, now),
    );
    return {
      id: v.id,
      label: `${v.brand} ${v.model}`,
      licensePlate: v.licensePlate,
      status: v.status,
      agencyCity: v.city,
      fuelLevel: fuel.level,
      fuelLive: fuel.live,
      mileage: odo.mileage,
      cleanliness: v.cleanliness,
      openDamages: v.damages.length,
      overdueReminders: overdueReminders.length,
      nextServiceKm: v.nextServiceKm,
    };
  });
}
