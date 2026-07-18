"use client";

import { LOCALE_LABELS } from "@/lib/customer-support/ui-labels";
import type { SupportLocale } from "@/lib/customer-support/types";

type SupportLocaleSwitcherProps = {
  locale: SupportLocale;
  locales: SupportLocale[];
  onChange: (locale: SupportLocale) => void;
  compact?: boolean;
};

export function SupportLocaleSwitcher({
  locale,
  locales,
  onChange,
  compact,
}: SupportLocaleSwitcherProps) {
  return (
    <div
      className={`flex flex-wrap gap-1 ${compact ? "" : "rounded-xl border border-zinc-200 bg-zinc-50 p-1"}`}
      role="group"
      aria-label="Langue du support"
    >
      {locales.map((loc) => (
        <button
          key={loc}
          type="button"
          onClick={() => onChange(loc)}
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            locale === loc
              ? "bg-emerald-600 text-white shadow-sm"
              : "text-zinc-600 hover:bg-white hover:text-zinc-900"
          }`}
        >
          {compact ? loc.toUpperCase() : LOCALE_LABELS[loc]}
        </button>
      ))}
    </div>
  );
}
