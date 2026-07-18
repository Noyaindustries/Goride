import { HOURS_PER_DAY } from "@/lib/format";
import type { RentalType } from "@/lib/booking-options";
import {
  getAdditionalService,
  type AdditionalServiceDefinition,
  type AdditionalServiceId,
} from "@/lib/additional-services/catalog";
import type {
  AdditionalServiceLine,
  AdditionalServiceSelection,
  AdditionalServicesQuote,
} from "@/lib/additional-services/types";

function billableDays(rentalType: RentalType, durationDays: number, durationHours: number): number {
  if (rentalType === "horaire") {
    return Math.max(1, Math.ceil(durationHours / HOURS_PER_DAY));
  }
  return Math.max(1, durationDays);
}

export type ChauffeurRates = {
  pricePerHour: number;
  pricePerDay: number;
};

function unitLabelFor(
  def: AdditionalServiceDefinition,
  billableDaysCount: number,
  chauffeurRates?: ChauffeurRates,
  rentalType?: RentalType,
  durationHours?: number,
): string {
  if (def.priceType === "chauffeur_dynamic" && chauffeurRates) {
    if (rentalType === "horaire") {
      const h = Math.max(1, durationHours ?? 1);
      return `${h} h × ${chauffeurRates.pricePerHour.toLocaleString("fr-FR")} FCFA/h`;
    }
    return `${billableDaysCount} j × ${chauffeurRates.pricePerDay.toLocaleString("fr-FR")} FCFA/j`;
  }
  if (def.priceType === "per_rental") return "forfait location";
  return `${billableDaysCount} j × ${def.price.toLocaleString("fr-FR")} FCFA/j`;
}

function lineAmountFor(
  def: AdditionalServiceDefinition,
  params: {
    rentalType: RentalType;
    durationDays: number;
    durationHours: number;
    billableDays: number;
    chauffeurRates?: ChauffeurRates;
  },
): number {
  if (def.priceType === "chauffeur_dynamic") {
    const rates = params.chauffeurRates;
    if (!rates) return 0;
    if (params.rentalType === "horaire") {
      return Math.round(rates.pricePerHour * Math.max(1, params.durationHours));
    }
    return Math.round(rates.pricePerDay * params.billableDays);
  }
  const multiplier = def.priceType === "per_day" ? params.billableDays : 1;
  return Math.round(def.price * multiplier);
}

export function normalizeAdditionalServiceSelections(
  raw: unknown,
): AdditionalServiceSelection[] {
  if (!Array.isArray(raw)) return [];
  const out: AdditionalServiceSelection[] = [];
  for (const item of raw) {
    let id: string | undefined;
    if (typeof item === "string") {
      id = item;
    } else if (item && typeof item === "object") {
      id = (item as { id?: string }).id;
    }
    const def = id ? getAdditionalService(id) : undefined;
    if (!def) continue;
    if (!out.some((s) => s.id === def.id)) {
      const chauffeurRequest =
        item &&
        typeof item === "object" &&
        def.id === "professional_chauffeur" &&
        (item as { chauffeurRequest?: AdditionalServiceSelection["chauffeurRequest"] })
          .chauffeurRequest
          ? (item as { chauffeurRequest: AdditionalServiceSelection["chauffeurRequest"] })
              .chauffeurRequest
          : undefined;
      out.push({ id: def.id, ...(chauffeurRequest ? { chauffeurRequest } : {}) });
    }
  }
  return out;
}

export function computeAdditionalServicesQuote(params: {
  selections: AdditionalServiceSelection[];
  rentalType: RentalType;
  durationDays: number;
  durationHours: number;
  chauffeurRates?: ChauffeurRates;
}): AdditionalServicesQuote {
  const days = billableDays(params.rentalType, params.durationDays, params.durationHours);
  const lines: AdditionalServiceLine[] = [];

  for (const sel of params.selections) {
    const def = getAdditionalService(sel.id);
    if (!def) continue;
    const amount = lineAmountFor(def, {
      rentalType: params.rentalType,
      durationDays: params.durationDays,
      durationHours: params.durationHours,
      billableDays: days,
      chauffeurRates: params.chauffeurRates,
    });
    lines.push({
      id: def.id as AdditionalServiceId,
      label: def.label,
      amount,
      unitLabel: unitLabelFor(
        def,
        days,
        params.chauffeurRates,
        params.rentalType,
        params.durationHours,
      ),
    });
  }

  return {
    lines,
    subtotal: lines.reduce((s, l) => s + l.amount, 0),
  };
}

const MISSION_LABELS: Record<string, string> = {
  transfer: "Transfert point à point",
  disposal: "Mise à disposition",
  event: "Événement / mariage",
  airport: "Transfert aéroport",
  business: "Business / réunions",
};

export function formatChauffeurRequestForNotes(
  details: AdditionalServiceSelection["chauffeurRequest"],
): string {
  if (!details) return "";
  const parts = [
    "Chauffeur GoRide (fourni et assigné par la plateforme) :",
    `• Type : ${MISSION_LABELS[details.missionType] ?? details.missionType}`,
  ];
  if (details.pickupDetail) parts.push(`• Prise en charge : ${details.pickupDetail}`);
  if (details.destinationDetail) parts.push(`• Destination : ${details.destinationDetail}`);
  if (details.passengerCount) parts.push(`• Passagers : ${details.passengerCount}`);
  if (details.language) parts.push(`• Langue souhaitée : ${details.language}`);
  if (details.notes) parts.push(`• Instructions : ${details.notes}`);
  return parts.join("\n");
}

export function formatAdditionalServicesForNotes(
  selections: AdditionalServiceSelection[],
): string {
  const lines: string[] = [];
  for (const sel of selections) {
    const def = getAdditionalService(sel.id);
    if (!def) continue;
    if (sel.id === "professional_chauffeur") {
      lines.push(formatChauffeurRequestForNotes(sel.chauffeurRequest) || `• ${def.label}`);
      continue;
    }
    lines.push(`• ${def.label}`);
  }
  if (lines.length === 0) return "";
  return ["Services additionnels :", ...lines].join("\n");
}

export function hasChauffeurServiceSelection(selections: AdditionalServiceSelection[]): boolean {
  return selections.some((s) => s.id === "professional_chauffeur");
}

export function mergeChauffeurIntoSelections(
  selections: AdditionalServiceSelection[],
  enabled: boolean,
  details?: AdditionalServiceSelection["chauffeurRequest"],
): AdditionalServiceSelection[] {
  const without = selections.filter((s) => s.id !== "professional_chauffeur");
  if (!enabled) return without;
  return [...without, { id: "professional_chauffeur", chauffeurRequest: details }];
}
