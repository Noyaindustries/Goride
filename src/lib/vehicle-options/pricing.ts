import { HOURS_PER_DAY } from "@/lib/format";
import type { RentalType } from "@/lib/booking-options";
import {
  getVehicleOption,
  VEHICLE_OPTIONS_CATALOG,
  type VehicleOptionDefinition,
} from "@/lib/vehicle-options/catalog";
import type {
  VehicleOptionLine,
  VehicleOptionSelection,
  VehicleOptionsQuote,
} from "@/lib/vehicle-options/types";

function billableDays(rentalType: RentalType, durationDays: number, durationHours: number): number {
  if (rentalType === "horaire") {
    return Math.max(1, Math.ceil(durationHours / HOURS_PER_DAY));
  }
  return Math.max(1, durationDays);
}

function unitLabelFor(def: VehicleOptionDefinition, rentalType: RentalType, billableDaysCount: number): string {
  if (def.priceType === "per_rental") return "forfait location";
  if (rentalType === "horaire") return `${billableDaysCount} j × ${def.price.toLocaleString("fr-FR")} FCFA`;
  return `${billableDaysCount} j × ${def.price.toLocaleString("fr-FR")} FCFA/j`;
}

export function normalizeVehicleOptionSelections(
  raw: unknown,
): VehicleOptionSelection[] {
  if (!Array.isArray(raw)) return [];
  const out: VehicleOptionSelection[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const id = (item as { id?: string }).id;
    const qty = Number((item as { quantity?: number }).quantity ?? 1);
    const def = id ? getVehicleOption(id) : undefined;
    if (!def || qty < 1) continue;
    const quantity = Math.min(def.maxQuantity, Math.floor(qty));
    const existing = out.find((s) => s.id === def.id);
    if (existing) {
      existing.quantity = Math.min(def.maxQuantity, existing.quantity + quantity);
    } else {
      out.push({ id: def.id, quantity });
    }
  }
  return out;
}

export function computeVehicleOptionsQuote(params: {
  selections: VehicleOptionSelection[];
  rentalType: RentalType;
  durationDays: number;
  durationHours: number;
}): VehicleOptionsQuote {
  const days = billableDays(params.rentalType, params.durationDays, params.durationHours);
  const lines: VehicleOptionLine[] = [];

  for (const sel of params.selections) {
    const def = getVehicleOption(sel.id);
    if (!def) continue;
    const quantity = Math.min(def.maxQuantity, Math.max(1, sel.quantity));
    const multiplier = def.priceType === "per_day" ? days : 1;
    const unitAmount = def.price;
    const amount = Math.round(unitAmount * multiplier * quantity);
    lines.push({
      id: def.id,
      label: def.label,
      quantity,
      unitLabel: unitLabelFor(def, params.rentalType, days),
      unitAmount,
      amount,
      category: def.category,
    });
  }

  return {
    lines,
    subtotal: lines.reduce((s, l) => s + l.amount, 0),
  };
}

export function formatVehicleOptionsForNotes(
  selections: VehicleOptionSelection[],
): string {
  const lines: string[] = [];
  for (const sel of selections) {
    const def = getVehicleOption(sel.id);
    if (!def) continue;
    lines.push(`• ${def.label}${sel.quantity > 1 ? ` ×${sel.quantity}` : ""}`);
  }
  if (lines.length === 0) return "";
  return ["Options véhicule :", ...lines].join("\n");
}

export function allVehicleOptionIds(): string[] {
  return VEHICLE_OPTIONS_CATALOG.map((o) => o.id);
}
