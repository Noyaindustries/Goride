import { CHECKOUT_CONFIG } from "@/lib/checkout/config";
import type { DetectedDamage } from "@/lib/checkout/damage-ai";

export type FeeLine = {
  id: string;
  label: string;
  amount: number;
  category: "fuel" | "late" | "damage" | "mileage" | "cleaning" | "other";
};

export type CheckoutFeesResult = {
  lines: FeeLine[];
  subtotal: number;
  currency: string;
};

export function computeCheckoutFees(params: {
  currency: string;
  totalPrice: number;
  startDate: Date;
  endDate: Date;
  fuelAtPickup: number | null;
  fuelAtReturn: number | null;
  odometerAtReturn: number | null;
  mileageAtPickup: number;
  returnedAt: Date;
  damages: DetectedDamage[];
}): CheckoutFeesResult {
  const lines: FeeLine[] = [];
  const rentalMs = Math.max(1, params.endDate.getTime() - params.startDate.getTime());
  const rentalDays = Math.max(1, Math.ceil(rentalMs / 86_400_000));

  if (params.fuelAtPickup != null && params.fuelAtReturn != null) {
    const shortfall = params.fuelAtPickup - params.fuelAtReturn;
    if (shortfall > CHECKOUT_CONFIG.fuelShortfallThresholdPercent) {
      lines.push({
        id: "fuel",
        label: `Carburant manquant (${shortfall} % sous le niveau de départ)`,
        amount: Math.round(shortfall * CHECKOUT_CONFIG.fuelFeePerPercent),
        category: "fuel",
      });
    }
  }

  const graceEnd = new Date(params.endDate);
  graceEnd.setMinutes(graceEnd.getMinutes() + CHECKOUT_CONFIG.lateGraceMinutes);
  if (params.returnedAt > graceEnd) {
    const lateHours = Math.ceil(
      (params.returnedAt.getTime() - graceEnd.getTime()) / 3_600_000,
    );
    const hourly = (params.totalPrice / rentalDays / 24) * 1.5;
    lines.push({
      id: "late",
      label: `Retard de restitution (${lateHours} h)`,
      amount: Math.round(lateHours * hourly),
      category: "late",
    });
  }

  const includedKm = rentalDays * CHECKOUT_CONFIG.includedKmPerDay;
  if (params.odometerAtReturn != null) {
    const driven = params.odometerAtReturn - params.mileageAtPickup;
    const excess = driven - includedKm;
    if (excess > 0) {
      lines.push({
        id: "mileage",
        label: `Kilométrage excédentaire (${excess} km)`,
        amount: Math.round(excess * CHECKOUT_CONFIG.excessKmFee),
        category: "mileage",
      });
    }
  }

  for (const d of params.damages) {
    if (!d.isNew) continue;
    lines.push({
      id: d.id,
      label: `Dommage : ${d.title}`,
      amount: d.estimatedCost,
      category: "damage",
    });
  }

  const interiorDamage = params.damages.find((d) =>
    /intérieur|sellerie|salissure/i.test(`${d.title} ${d.location ?? ""}`),
  );
  if (interiorDamage && !lines.some((l) => l.id === interiorDamage.id)) {
    lines.push({
      id: interiorDamage.id,
      label: `Dommage : ${interiorDamage.title}`,
      amount: interiorDamage.estimatedCost,
      category: "damage",
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.amount, 0);
  return { lines, subtotal, currency: params.currency };
}
