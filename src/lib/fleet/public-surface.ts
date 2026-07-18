import type { VehicleConditionPayload } from "@/lib/fleet/condition";
import { VehicleDamageStatus } from "@prisma/client";

/** Données véhicule exposables sur la fiche publique (sans détails opérationnels internes). */
export function toPublicVehicleCondition(
  condition: VehicleConditionPayload,
): Omit<VehicleConditionPayload, "lastServiceKm" | "lastServiceAt" | "nextServiceKm"> & {
  damages: Array<{
    id: string;
    title: string;
    description: string | null;
    location: string | null;
    severity: string;
    status: string;
    photoUrls: string[];
    reportedAt: string;
  }>;
} {
  const visibleDamages = condition.damages.filter(
    (d) => d.status !== VehicleDamageStatus.resolu,
  );

  return {
    vehicleId: condition.vehicleId,
    fuelLevel: condition.fuelLevel,
    fuelLabel: condition.fuelLabel,
    fuelLive: condition.fuelLive,
    fuelUpdatedAt: condition.fuelUpdatedAt,
    mileage: condition.mileage,
    mileageLive: condition.mileageLive,
    cleanliness: condition.cleanliness,
    cleanlinessLabel: condition.cleanlinessLabel,
    cleanlinessScore: condition.cleanlinessScore,
    cleanlinessNote: condition.cleanlinessNote,
    cleanlinessUpdatedAt: condition.cleanlinessUpdatedAt,
    openDamages: visibleDamages.length,
    damages: visibleDamages.map((d) => ({
      id: d.id,
      title: d.title,
      description: d.description ? d.description.slice(0, 280) : null,
      location: d.location,
      severity: d.severity,
      status: d.status,
      photoUrls: d.photoUrls,
      reportedAt: d.reportedAt,
    })),
    reminders: condition.reminders
      .filter((r) => !r.completed)
      .slice(0, 8)
      .map((r) => ({
        id: r.id,
        type: r.type,
        title: r.title,
        description: r.description ? r.description.slice(0, 200) : null,
        manufacturerCode: null,
        dueAtKm: r.dueAtKm,
        dueAtDate: r.dueAtDate,
        overdue: r.overdue,
        completed: r.completed,
      })),
    refreshedAt: condition.refreshedAt,
  };
}

export function toPublicVehicleTelemetry(condition: VehicleConditionPayload) {
  return {
    vehicleId: condition.vehicleId,
    fuelLevel: condition.fuelLevel,
    fuelLabel: condition.fuelLabel,
    fuelLive: condition.fuelLive,
    fuelUpdatedAt: condition.fuelUpdatedAt,
    mileage: condition.mileage,
    mileageLive: condition.mileageLive,
    cleanliness: condition.cleanliness,
    cleanlinessLabel: condition.cleanlinessLabel,
    cleanlinessScore: condition.cleanlinessScore,
    openDamages: condition.openDamages,
    overdueReminders: condition.reminders.filter((r) => r.overdue && !r.completed).length,
    refreshedAt: condition.refreshedAt,
  };
}
