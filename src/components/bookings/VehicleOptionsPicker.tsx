"use client";

import { useMemo } from "react";
import {
  catalogByCategory,
  getVehicleOption,
  VEHICLE_OPTION_CATEGORIES,
  type VehicleOptionCategory,
  type VehicleOptionDefinition,
  type VehicleOptionId,
} from "@/lib/vehicle-options/catalog";
import type { VehicleOptionSelection } from "@/lib/vehicle-options/types";
import { formatPrice } from "@/lib/format";

type VehicleOptionsPickerProps = {
  currency: string;
  selections: VehicleOptionSelection[];
  onChange: (next: VehicleOptionSelection[]) => void;
  billableDays: number;
  disabled?: boolean;
};

function selectionMap(selections: VehicleOptionSelection[]): Map<VehicleOptionId, number> {
  return new Map(selections.map((s) => [s.id, s.quantity]));
}

function priceHint(def: VehicleOptionDefinition, billableDays: number, currency: string): string {
  if (def.priceType === "per_rental") {
    return formatPrice(def.price, currency);
  }
  const total = def.price * billableDays;
  return `${formatPrice(def.price, currency)}/j · ${formatPrice(total, currency)}`;
}

export function VehicleOptionsPicker({
  currency,
  selections,
  onChange,
  billableDays,
  disabled,
}: VehicleOptionsPickerProps) {
  const grouped = useMemo(() => catalogByCategory(), []);
  const map = useMemo(() => selectionMap(selections), [selections]);

  function setQuantity(id: VehicleOptionId, quantity: number) {
    const def = getVehicleOption(id);
    if (!def) return;
    const q = Math.max(0, Math.min(def.maxQuantity, quantity));
    const next = selections.filter((s) => s.id !== id);
    if (q > 0) next.push({ id, quantity: q });
    onChange(next);
  }

  function toggle(id: VehicleOptionId) {
    const current = map.get(id) ?? 0;
    setQuantity(id, current > 0 ? 0 : 1);
  }

  return (
    <div className="space-y-5">
      {(Object.keys(VEHICLE_OPTION_CATEGORIES) as VehicleOptionCategory[]).map((cat) => {
        const meta = VEHICLE_OPTION_CATEGORIES[cat];
        const items = grouped[cat];
        if (items.length === 0) return null;
        return (
          <div key={cat}>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-zinc-800">
              <i className={`fas ${meta.icon} text-emerald-600`} aria-hidden />
              {meta.label}
            </h3>
            <ul className="space-y-2">
              {items.map((opt) => {
                const qty = map.get(opt.id) ?? 0;
                const checked = qty > 0;
                return (
                  <li
                    key={opt.id}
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
                        onChange={() => toggle(opt.id)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <i className={`fas ${opt.icon} text-zinc-500`} aria-hidden />
                          <span className="font-medium text-zinc-900">{opt.label}</span>
                          {opt.hint ? (
                            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] text-zinc-600">
                              {opt.hint}
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block text-xs text-zinc-500">{opt.description}</span>
                        <span className="mt-1 block text-xs font-semibold text-emerald-700">
                          {priceHint(opt, billableDays, currency)}
                        </span>
                      </span>
                    </label>
                    {checked && opt.maxQuantity > 1 ? (
                      <div className="mt-2 flex items-center gap-2 pl-7">
                        <span className="text-xs text-zinc-600">Quantité</span>
                        <select
                          value={qty}
                          disabled={disabled}
                          onChange={(e) => setQuantity(opt.id, Number(e.target.value))}
                          className="rounded-lg border border-zinc-200 px-2 py-1 text-xs"
                        >
                          {Array.from({ length: opt.maxQuantity }, (_, i) => i + 1).map((n) => (
                            <option key={n} value={n}>
                              {n}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : null}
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
