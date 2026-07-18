"use client";

import {
  INSURANCE_ADDONS,
  INSURANCE_CATEGORIES,
  INSURANCE_PACKAGES,
  type InsuranceAddonId,
  type InsurancePackageId,
} from "@/lib/insurance/catalog";
import type { InsuranceSelection } from "@/lib/insurance/types";
import { formatPrice } from "@/lib/format";

type InsurancePickerProps = {
  currency: string;
  selection: InsuranceSelection;
  onChange: (next: InsuranceSelection) => void;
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

function addonPriceHint(
  addon: (typeof INSURANCE_ADDONS)[number],
  billableDays: number,
  currency: string,
): string {
  if (addon.priceType === "per_day") {
    return `${formatPrice(addon.price, currency)}/j · ${formatPrice(addon.price * billableDays, currency)}`;
  }
  if (addon.priceType === "percent_of_rental") {
    return `${addon.percentOfRental ?? 8} % du montant location`;
  }
  return formatPrice(addon.price, currency);
}

export function InsurancePicker({
  currency,
  selection,
  onChange,
  billableDays,
  disabled,
}: InsurancePickerProps) {
  function setPackage(packageId: InsurancePackageId) {
    onChange({ ...selection, packageId });
  }

  function toggleAddon(id: InsuranceAddonId) {
    const has = selection.addons.includes(id);
    onChange({
      ...selection,
      addons: has ? selection.addons.filter((a) => a !== id) : [...selection.addons, id],
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-zinc-800">
          <i className={`fas ${INSURANCE_CATEGORIES.coverage.icon} text-sky-600`} aria-hidden />
          {INSURANCE_CATEGORIES.coverage.label}
        </h3>
        <ul className="space-y-2">
          {INSURANCE_PACKAGES.map((pkg) => {
            const selected = selection.packageId === pkg.id;
            return (
              <li key={pkg.id}>
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                    selected
                      ? "border-sky-300 bg-sky-50/80"
                      : "border-zinc-200 bg-white hover:border-zinc-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="insurance-package"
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
                    {pkg.franchiseNote ? (
                      <span className="mt-1 block text-[10px] text-zinc-400">{pkg.franchiseNote}</span>
                    ) : null}
                    <span className="mt-1 block text-xs font-semibold text-sky-700">
                      {packagePriceHint(pkg.price, pkg.priceType, billableDays, currency)}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-zinc-800">
          <i className="fas fa-plus-circle text-sky-600" aria-hidden />
          Garanties complémentaires
        </h3>
        <ul className="space-y-2">
          {INSURANCE_ADDONS.map((addon) => {
            const checked = selection.addons.includes(addon.id);
            const cat = INSURANCE_CATEGORIES[addon.category];
            return (
              <li key={addon.id}>
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                    checked
                      ? "border-sky-300 bg-sky-50/80"
                      : "border-zinc-200 bg-white hover:border-zinc-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggleAddon(addon.id)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <i className={`fas ${addon.icon} text-zinc-500`} aria-hidden />
                      <span className="font-medium text-zinc-900">{addon.label}</span>
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] text-zinc-600">
                        {cat.label}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs text-zinc-500">{addon.description}</span>
                    <span className="mt-1 block text-xs font-semibold text-sky-700">
                      {addonPriceHint(addon, billableDays, currency)}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
