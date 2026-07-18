"use client";

import {
  ROADSIDE_ASSISTANCE_PACKAGES,
  ROADSIDE_BENEFITS,
  type RoadsideAssistancePackageId,
} from "@/lib/roadside-assistance/catalog";
import type { RoadsideAssistanceSelection } from "@/lib/roadside-assistance/types";
import { formatPrice } from "@/lib/format";

type RoadsideAssistancePickerProps = {
  currency: string;
  selection: RoadsideAssistanceSelection;
  onChange: (next: RoadsideAssistanceSelection) => void;
  billableDays: number;
  disabled?: boolean;
};

function packagePriceHint(
  price: number,
  priceType: "included" | "per_day",
  billableDays: number,
  currency: string,
): string {
  if (priceType === "included" || price === 0) return "Inclus";
  return `${formatPrice(price, currency)}/j · ${formatPrice(price * billableDays, currency)}`;
}

export function RoadsideAssistancePicker({
  currency,
  selection,
  onChange,
  billableDays,
  disabled,
}: RoadsideAssistancePickerProps) {
  function setPackage(packageId: RoadsideAssistancePackageId) {
    onChange({ packageId });
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-2">
        {ROADSIDE_ASSISTANCE_PACKAGES.map((pkg) => {
          const selected = selection.packageId === pkg.id;
          return (
            <li key={pkg.id}>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                  selected
                    ? "border-amber-300 bg-amber-50/80"
                    : "border-zinc-200 bg-white hover:border-zinc-300"
                }`}
              >
                <input
                  type="radio"
                  name="roadside-package"
                  className="mt-1"
                  checked={selected}
                  disabled={disabled}
                  onChange={() => setPackage(pkg.id)}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <i className={`fas ${pkg.icon} text-zinc-500`} aria-hidden />
                    <span className="font-medium text-zinc-900">{pkg.label}</span>
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500">{pkg.description}</span>
                  <span className="mt-1 block text-xs font-semibold text-amber-800">
                    {packagePriceHint(pkg.price, pkg.priceType, billableDays, currency)}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {selection.packageId === "roadside_24_7" ? (
        <ul className="rounded-xl border border-amber-100 bg-amber-50/50 p-3 text-xs text-zinc-700">
          {ROADSIDE_BENEFITS.map((b) => (
            <li key={b.id} className="flex items-start gap-2 py-1">
              <i className={`fas ${b.icon} mt-0.5 text-amber-700`} aria-hidden />
              {b.label}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
