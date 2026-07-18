import {
  CleanlinessLevel,
  FuelType,
  MaintenanceReminderType,
  VehicleDamageStatus,
  VehicleStatus,
  type MaintenanceReminder,
  type Vehicle,
  type VehicleDamage,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

const SERVICE_INTERVAL_KM = 15_000;
const SERVICE_INTERVAL_MONTHS = 12;

export function serviceIntervalKm(category: Vehicle["category"]): number {
  if (category === "premium" || category === "luxe") return 12_000;
  if (category === "electrique") return 20_000;
  return SERVICE_INTERVAL_KM;
}

/** Niveau carburant/batterie « live » (légère dérive en location). */
export function computeLiveFuelLevel(
  vehicle: Pick<Vehicle, "id" | "status" | "fuelLevel" | "fuelType" | "fuelUpdatedAt">,
  at = Date.now(),
): { level: number; live: boolean; label: string } {
  const electric = vehicle.fuelType === FuelType.electrique;
  const label = electric ? "Batterie" : "Carburant";

  if (vehicle.status !== VehicleStatus.en_location) {
    return { level: vehicle.fuelLevel, live: Boolean(vehicle.fuelUpdatedAt), label };
  }

  const baseTime = vehicle.fuelUpdatedAt?.getTime() ?? at - 3_600_000;
  const hoursActive = Math.max(0, (at - baseTime) / 3_600_000);
  const drainPerHour = electric ? 4 : 2.5;
  const level = Math.max(5, Math.round(vehicle.fuelLevel - hoursActive * drainPerHour));
  return { level, live: true, label };
}

export function computeLiveMileage(
  vehicle: Pick<Vehicle, "id" | "status" | "mileage">,
  at = Date.now(),
): { mileage: number; live: boolean } {
  if (vehicle.status !== VehicleStatus.en_location) {
    return { mileage: vehicle.mileage, live: false };
  }
  let hash = 0;
  for (let i = 0; i < vehicle.id.length; i++) hash += vehicle.id.charCodeAt(i);
  const kmAdded = Math.floor((at / 120_000) % 40) + (hash % 12);
  return { mileage: vehicle.mileage + kmAdded, live: true };
}

export function isReminderOverdue(
  reminder: Pick<MaintenanceReminder, "dueAtKm" | "dueAtDate" | "completedAt">,
  currentMileage: number,
  at = Date.now(),
): boolean {
  if (reminder.completedAt) return false;
  if (reminder.dueAtKm != null && currentMileage >= reminder.dueAtKm) return true;
  if (reminder.dueAtDate && reminder.dueAtDate.getTime() <= at) return true;
  return false;
}

export function cleanlinessLabel(level: CleanlinessLevel): string {
  const map: Record<CleanlinessLevel, string> = {
    excellent: "Excellent",
    bon: "Bon",
    moyen: "Moyen",
    a_revoir: "À revoir",
  };
  return map[level];
}

export function cleanlinessScore(level: CleanlinessLevel): number {
  const map: Record<CleanlinessLevel, number> = {
    excellent: 5,
    bon: 4,
    moyen: 3,
    a_revoir: 2,
  };
  return map[level];
}

export async function ensureDefaultMaintenanceReminders(vehicle: Vehicle) {
  const existing = await prisma.maintenanceReminder.count({ where: { vehicleId: vehicle.id } });
  if (existing > 0) return;

  const interval = serviceIntervalKm(vehicle.category);
  const nextKm = vehicle.nextServiceKm ?? vehicle.mileage + interval;
  const nextDate = new Date();
  nextDate.setMonth(nextDate.getMonth() + SERVICE_INTERVAL_MONTHS);

  await prisma.maintenanceReminder.createMany({
    data: [
      {
        vehicleId: vehicle.id,
        type: MaintenanceReminderType.revision,
        title: "Révision périodique",
        description: `Vidange, filtres et contrôles — tous les ${interval.toLocaleString("fr-FR")} km.`,
        dueAtKm: nextKm,
        dueAtDate: nextDate,
      },
      {
        vehicleId: vehicle.id,
        type: MaintenanceReminderType.constructeur,
        title: "Rappel constructeur",
        description: `Campagne ${vehicle.brand} — entretien recommandé par le manufacturier.`,
        manufacturerCode: `${vehicle.brand.toUpperCase()}-${vehicle.year}-SVC`,
        dueAtDate: nextDate,
        dueAtKm: nextKm,
      },
      ...(vehicle.fuelType === FuelType.electrique
        ? [
            {
              vehicleId: vehicle.id,
              type: MaintenanceReminderType.batterie,
              title: "Contrôle batterie traction",
              description: "Diagnostic capacité et système de charge.",
              dueAtKm: vehicle.mileage + 30_000,
            },
          ]
        : []),
    ],
  });

  if (vehicle.nextServiceKm == null) {
    await prisma.vehicle.update({
      where: { id: vehicle.id },
      data: { nextServiceKm: nextKm },
    });
  }
}

export type VehicleConditionPayload = {
  vehicleId: string;
  fuelLevel: number;
  fuelLabel: string;
  fuelLive: boolean;
  fuelUpdatedAt: string | null;
  mileage: number;
  mileageLive: boolean;
  cleanliness: CleanlinessLevel;
  cleanlinessLabel: string;
  cleanlinessScore: number;
  cleanlinessNote: string | null;
  cleanlinessUpdatedAt: string | null;
  lastServiceKm: number | null;
  lastServiceAt: string | null;
  nextServiceKm: number | null;
  openDamages: number;
  damages: {
    id: string;
    title: string;
    description: string | null;
    location: string | null;
    severity: string;
    status: string;
    photoUrls: string[];
    reportedAt: string;
  }[];
  reminders: {
    id: string;
    type: string;
    title: string;
    description: string | null;
    manufacturerCode: string | null;
    dueAtKm: number | null;
    dueAtDate: string | null;
    overdue: boolean;
    completed: boolean;
  }[];
  refreshedAt: string;
};

export async function buildVehicleCondition(vehicleId: string): Promise<VehicleConditionPayload | null> {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    include: {
      damages: { orderBy: { reportedAt: "desc" } },
      maintenanceReminders: { orderBy: { dueAtDate: "asc" } },
    },
  });
  if (!vehicle) return null;

  await ensureDefaultMaintenanceReminders(vehicle);

  const reminders = await prisma.maintenanceReminder.findMany({
    where: { vehicleId },
    orderBy: [{ completedAt: "asc" }, { dueAtDate: "asc" }],
  });

  const now = Date.now();
  const fuel = computeLiveFuelLevel(vehicle, now);
  const odo = computeLiveMileage(vehicle, now);

  const visibleDamages = vehicle.damages.filter(
    (d) => d.status !== VehicleDamageStatus.resolu,
  );

  return {
    vehicleId: vehicle.id,
    fuelLevel: fuel.level,
    fuelLabel: fuel.label,
    fuelLive: fuel.live,
    fuelUpdatedAt: vehicle.fuelUpdatedAt?.toISOString() ?? null,
    mileage: odo.mileage,
    mileageLive: odo.live,
    cleanliness: vehicle.cleanliness,
    cleanlinessLabel: cleanlinessLabel(vehicle.cleanliness),
    cleanlinessScore: cleanlinessScore(vehicle.cleanliness),
    cleanlinessNote: vehicle.cleanlinessNote,
    cleanlinessUpdatedAt: vehicle.cleanlinessUpdatedAt?.toISOString() ?? null,
    lastServiceKm: vehicle.lastServiceKm,
    lastServiceAt: vehicle.lastServiceAt?.toISOString() ?? null,
    nextServiceKm: vehicle.nextServiceKm,
    openDamages: visibleDamages.length,
    damages: vehicle.damages.map((d) => serializeDamage(d)),
    reminders: reminders.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      description: r.description,
      manufacturerCode: r.manufacturerCode,
      dueAtKm: r.dueAtKm,
      dueAtDate: r.dueAtDate?.toISOString() ?? null,
      overdue: isReminderOverdue(r, odo.mileage, now),
      completed: Boolean(r.completedAt),
    })),
    refreshedAt: new Date(now).toISOString(),
  };
}

function serializeDamage(d: VehicleDamage) {
  return {
    id: d.id,
    title: d.title,
    description: d.description,
    location: d.location,
    severity: d.severity,
    status: d.status,
    photoUrls: d.photoUrls.map(publicDamagePhotoUrl),
    reportedAt: d.reportedAt.toISOString(),
  };
}

export function publicDamagePhotoUrl(stored: string): string {
  if (stored.startsWith("/api/")) return stored;
  if (stored.startsWith("http")) return stored;
  return `/api/fleet/damage-photos?f=${encodeURIComponent(stored)}`;
}
