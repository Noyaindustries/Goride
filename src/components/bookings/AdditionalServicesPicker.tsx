"use client";

import { useMemo } from "react";
import {
  ADDITIONAL_SERVICE_CATEGORIES,
  catalogByCategory,
  getAdditionalService,
  type AdditionalServiceCategory,
  type AdditionalServiceDefinition,
  type AdditionalServiceId,
} from "@/lib/additional-services/catalog";
import type { ChauffeurRates } from "@/lib/additional-services/pricing";
import type { AdditionalServiceSelection } from "@/lib/additional-services/types";
import type { RentalType } from "@/lib/booking-options";
import { formatPrice } from "@/lib/format";

type AdditionalServicesPickerProps = {
  currency: string;
  selections: AdditionalServiceSelection[];
  onChange: (next: AdditionalServiceSelection[]) => void;
  billableDays: number;
  rentalType: RentalType;
  durationHours: number;
  chauffeurRates?: ChauffeurRates;
  chauffeurGoRideEnabled?: boolean;
  disabled?: boolean;
};

const HIDDEN_IN_PICKER = new Set<AdditionalServiceId>([
  "professional_chauffeur",
  "prepaid_fuel",
]);

function selectedIds(selections: AdditionalServiceSelection[]): Set<AdditionalServiceId> {
  return new Set(selections.map((s) => s.id));
}

function priceHint(
  def: AdditionalServiceDefinition,
  billableDays: number,
  currency: string,
  rentalType: RentalType,
  durationHours: number,
  chauffeurRates?: ChauffeurRates,
): string {
  if (def.priceType === "chauffeur_dynamic" && chauffeurRates) {
    if (rentalType === "horaire") {
      const h = Math.max(1, durationHours);
      const total = chauffeurRates.pricePerHour * h;
      return `${formatPrice(chauffeurRates.pricePerHour, currency)}/h · ${formatPrice(total, currency)}`;
    }
    const total = chauffeurRates.pricePerDay * billableDays;
    return `${formatPrice(chauffeurRates.pricePerDay, currency)}/j · ${formatPrice(total, currency)}`;
  }
  if (def.priceType === "per_rental") {
    return formatPrice(def.price, currency);
  }
  const total = def.price * billableDays;
  return `${formatPrice(def.price, currency)}/j · ${formatPrice(total, currency)}`;
}

export function AdditionalServicesPicker({
  currency,
  selections,
  onChange,
  billableDays,
  rentalType,
  durationHours,
  chauffeurRates,
  chauffeurGoRideEnabled,
  disabled,
}: AdditionalServicesPickerProps) {
  const grouped = useMemo(() => catalogByCategory(), []);
  const active = useMemo(() => selectedIds(selections), [selections]);

  function toggle(id: AdditionalServiceId) {
    if (active.has(id)) {
      onChange(selections.filter((s) => s.id !== id));
      return;
    }
    if (!getAdditionalService(id)) return;
    onChange([...selections, { id }]);
  }

  return (
    <div className="space-y-5">
      {(Object.keys(ADDITIONAL_SERVICE_CATEGORIES) as AdditionalServiceCategory[]).map((cat) => {
        const meta = ADDITIONAL_SERVICE_CATEGORIES[cat];
        const items = grouped[cat].filter((svc) => {
          if (HIDDEN_IN_PICKER.has(svc.id)) return false;
          if (chauffeurGoRideEnabled && svc.id === "additional_driver") return false;
          return true;
        });
        if (items.length === 0) return null;
        return (
          <div key={cat}>
            <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              <i className={`fas ${meta.icon} text-emerald-600`} aria-hidden />
              {meta.label}
            </h4>
            <ul className="space-y-2">
              {items.map((svc) => {
                const checked = active.has(svc.id);
                return (
                  <li
                    key={svc.id}
                    className={`rounded-xl border p-3 transition ${
                      checked
                        ? "border-emerald-300 bg-emerald-50/80"
                        : "border-zinc-200 bg-white hover:border-zinc-300"
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => toggle(svc.id)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <i className={`fas ${svc.icon} text-zinc-500`} aria-hidden />
                          <span className="font-medium text-zinc-900">{svc.label}</span>
                        </span>
                        <span className="mt-0.5 block text-xs text-zinc-500">{svc.description}</span>
                        <span className="mt-1 block text-xs font-semibold text-emerald-700">
                          {priceHint(
                            svc,
                            billableDays,
                            currency,
                            rentalType,
                            durationHours,
                            chauffeurRates,
                          )}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
