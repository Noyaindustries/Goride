import { HOURS_PER_DAY } from "@/lib/format";
import type { RentalType } from "@/lib/booking-options";
import {
  getRoadsidePackage,
  type RoadsideAssistancePackageId,
} from "@/lib/roadside-assistance/catalog";
import type {
  RoadsideAssistanceLine,
  RoadsideAssistanceQuote,
  RoadsideAssistanceSelection,
} from "@/lib/roadside-assistance/types";

function billableDays(rentalType: RentalType, durationDays: number, durationHours: number): number {
  if (rentalType === "horaire") {
    return Math.max(1, Math.ceil(durationHours / HOURS_PER_DAY));
  }
  return Math.max(1, durationDays);
}

export function normalizeRoadsideAssistanceSelection(raw: unknown): RoadsideAssistanceSelection {
  const fallback = { packageId: "none" as RoadsideAssistancePackageId };
  if (!raw || typeof raw !== "object") return fallback;
  const pkg = (raw as { packageId?: string }).packageId;
  return { packageId: pkg === "roadside_24_7" ? "roadside_24_7" : "none" };
}

export function computeRoadsideAssistanceQuote(params: {
  selection: RoadsideAssistanceSelection;
  rentalType: RentalType;
  durationDays: number;
  durationHours: number;
}): RoadsideAssistanceQuote {
  const days = billableDays(params.rentalType, params.durationDays, params.durationHours);
  const pkg = getRoadsidePackage(params.selection.packageId) ?? getRoadsidePackage("none")!;
  const lines: RoadsideAssistanceLine[] = [];

  if (pkg.priceType === "included" || pkg.price === 0 || pkg.id === "none") {
    lines.push({
      id: pkg.id,
      label: pkg.label,
      amount: 0,
      included: true,
      unitLabel: pkg.id === "none" ? "—" : "Inclus",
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

  return {
    packageId: params.selection.packageId,
    lines,
    subtotal: lines.reduce((s, l) => s + l.amount, 0),
  };
}

export function formatRoadsideAssistanceForNotes(
  selection: RoadsideAssistanceSelection,
): string {
  if (selection.packageId === "none") return "";
  const pkg = getRoadsidePackage(selection.packageId);
  return ["Assistance routière :", `• ${pkg?.label ?? selection.packageId}`].join("\n");
}
