import { HOURS_PER_DAY } from "@/lib/format";
import type { RentalType } from "@/lib/booking-options";
import {
  getInsuranceAddon,
  getInsurancePackage,
  type InsuranceAddonId,
  type InsurancePackageId,
} from "@/lib/insurance/catalog";
import type { InsuranceLine, InsuranceQuote, InsuranceSelection } from "@/lib/insurance/types";

function billableDays(rentalType: RentalType, durationDays: number, durationHours: number): number {
  if (rentalType === "horaire") {
    return Math.max(1, Math.ceil(durationHours / HOURS_PER_DAY));
  }
  return Math.max(1, durationDays);
}

export function normalizeInsuranceSelection(raw: unknown): InsuranceSelection {
  const fallback = { packageId: "basic" as InsurancePackageId, addons: [] as InsuranceAddonId[] };
  if (!raw || typeof raw !== "object") return fallback;

  const pkg = (raw as { packageId?: string }).packageId;
  const packageId: InsurancePackageId =
    pkg === "all_risk" ? "all_risk" : "basic";

  const addonsRaw = (raw as { addons?: unknown }).addons;
  const addons: InsuranceAddonId[] = [];
  if (Array.isArray(addonsRaw)) {
    for (const id of addonsRaw) {
      if (typeof id === "string" && getInsuranceAddon(id)) {
        if (!addons.includes(id as InsuranceAddonId)) {
          addons.push(id as InsuranceAddonId);
        }
      }
    }
  }

  return { packageId, addons };
}

export function computeInsuranceQuote(params: {
  selection: InsuranceSelection;
  rentalType: RentalType;
  durationDays: number;
  durationHours: number;
  /** Location + options véhicule + services additionnels (hors assurance) — pour % annulation */
  insurableSubtotal: number;
}): InsuranceQuote {
  const days = billableDays(params.rentalType, params.durationDays, params.durationHours);
  const lines: InsuranceLine[] = [];

  const pkg = getInsurancePackage(params.selection.packageId) ?? getInsurancePackage("basic")!;
  if (pkg.priceType === "included" || pkg.price === 0) {
    lines.push({
      id: pkg.id,
      label: pkg.label,
      amount: 0,
      included: true,
      unitLabel: "Inclus",
    });
  } else {
    const amount = Math.round(pkg.price * days);
    lines.push({
      id: pkg.id,
      label: pkg.label,
      amount,
      included: false,
      unitLabel: `${days} j × ${pkg.price.toLocaleString("fr-FR")} FCFA/j`,
    });
  }

  for (const addonId of params.selection.addons) {
    const addon = getInsuranceAddon(addonId);
    if (!addon) continue;

    let amount = 0;
    let unitLabel = "";

    if (addon.priceType === "per_day") {
      amount = Math.round(addon.price * days);
      unitLabel = `${days} j × ${addon.price.toLocaleString("fr-FR")} FCFA/j`;
    } else if (addon.priceType === "per_rental") {
      amount = addon.price;
      unitLabel = "forfait location";
    } else if (addon.priceType === "percent_of_rental") {
      const pct = addon.percentOfRental ?? 8;
      amount = Math.round((params.insurableSubtotal * pct) / 100);
      unitLabel = `${pct} % du montant location`;
    }

    lines.push({
      id: addon.id,
      label: addon.label,
      amount,
      included: false,
      unitLabel,
    });
  }

  return {
    packageId: params.selection.packageId,
    lines,
    subtotal: lines.reduce((s, l) => s + l.amount, 0),
  };
}

export function formatInsuranceForNotes(selection: InsuranceSelection): string {
  const pkg = getInsurancePackage(selection.packageId);
  const lines: string[] = [`Formule : ${pkg?.label ?? selection.packageId}`];
  for (const id of selection.addons) {
    const addon = getInsuranceAddon(id);
    if (addon) lines.push(`• ${addon.label}`);
  }
  if (selection.addons.length === 0 && selection.packageId === "basic") {
    return "";
  }
  return ["Assurances :", ...lines].join("\n");
}
