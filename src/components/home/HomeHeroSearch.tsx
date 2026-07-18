"use client";

import { PickupLocationSearch } from "@/components/bookings/PickupLocationSearch";
import {
  CATEGORY_OPTIONS,
  longTripEndDate,
  type HomeSearchState,
} from "@/lib/home-search";
import type { VehiclePickupLocation } from "@/lib/booking-options";

type HomeHeroSearchProps = {
  search: HomeSearchState;
  pickupAgencies: VehiclePickupLocation[];
  pickupAgenciesLoading: boolean;
  onSearchChange: (patch: Partial<HomeSearchState>) => void;
  onSearch: () => void;
};

export function HomeHeroSearch({
  search,
  pickupAgencies,
  pickupAgenciesLoading,
  onSearchChange,
  onSearch,
}: HomeHeroSearchProps) {
  const minDate = new Date().toISOString().split("T")[0];

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSearch();
  }

  return (
    <form className="hero-search" onSubmit={handleSubmit} aria-label="Recherche rapide">
      <div className="hero-search-glow" aria-hidden />
      <div className="hero-search-inner">
        <div className="hero-search-field hero-search-field--wide">
          <label htmlFor="hero-pickup">
            <i className="fas fa-map-marker-alt" aria-hidden />
            Prise en charge
          </label>
          <PickupLocationSearch
            variant="compact"
            allowClear
            agencies={pickupAgencies}
            agenciesLoading={pickupAgenciesLoading}
            value={search.pickupLocation}
            onChange={(location) =>
              onSearchChange({
                pickupLocation: location,
                city: location?.city?.trim() ?? "",
              })
            }
          />
        </div>
        <div className="hero-search-field">
          <label htmlFor="hero-start">
            <i className="fas fa-calendar" aria-hidden />
            Départ
          </label>
          <input
            id="hero-start"
            type="date"
            min={minDate}
            value={search.startDate}
            onChange={(e) => {
              const startDate = e.target.value;
              const patch: Partial<HomeSearchState> = { startDate };
              if (search.tripType === 1) patch.endDate = longTripEndDate(startDate);
              onSearchChange(patch);
            }}
          />
        </div>
        <div className="hero-search-field">
          <label htmlFor="hero-end">
            <i className="fas fa-calendar-check" aria-hidden />
            Retour
          </label>
          <input
            id="hero-end"
            type="date"
            min={search.startDate || minDate}
            value={search.endDate}
            disabled={search.tripType === 1}
            onChange={(e) => onSearchChange({ endDate: e.target.value })}
          />
        </div>
        <div className="hero-search-field">
          <label htmlFor="hero-category">
            <i className="fas fa-car" aria-hidden />
            Catégorie
          </label>
          <select
            id="hero-category"
            value={search.category}
            onChange={(e) => onSearchChange({ category: e.target.value })}
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value || "all"} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="hero-search-submit">
          <i className="fas fa-search" aria-hidden />
          <span>Rechercher</span>
        </button>
      </div>
      <p className="hero-search-hint">
        <i className="fas fa-shield-halved" aria-hidden />
        Tarifs en FCFA à l&apos;heure · Confirmation en moins de 3 minutes
      </p>
    </form>
  );
}
