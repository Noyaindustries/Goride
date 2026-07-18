"use client";

import type { RentalType } from "@/lib/booking-options";
import { useFleetCategories } from "@/hooks/useFleetCategories";

export type VehicleCatalogFilters = {
  category: string;
  city: string;
  start: string;
  end: string;
  rentalType?: RentalType;
};

export function VehicleFilters({
  filters,
  onChange,
}: {
  filters: VehicleCatalogFilters;
  onChange: (filters: VehicleCatalogFilters) => void;
}) {
  const { categories, loading } = useFleetCategories(false);

  return (
    <div className="grid gap-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-3 sm:p-5">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-zinc-300">Catégorie</span>
        <select
          value={filters.category}
          onChange={(e) => onChange({ ...filters, category: e.target.value })}
          className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-zinc-100 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          disabled={loading}
        >
          <option value="">Toutes catégories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-zinc-300">Début</span>
        <input
          type="date"
          value={filters.start}
          onChange={(e) => onChange({ ...filters, start: e.target.value })}
          className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-zinc-100 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-zinc-300">Fin</span>
        <input
          type="date"
          value={filters.end}
          min={filters.start || undefined}
          onChange={(e) => onChange({ ...filters, end: e.target.value })}
          className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-zinc-100 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
        />
      </label>
    </div>
  );
}
