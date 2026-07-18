"use client";

import Link from "next/link";
import { PickupLocationSearch } from "@/components/bookings/PickupLocationSearch";
import type { VehiclePickupLocation } from "@/lib/booking-options";
import {
  CATEGORY_OPTIONS,
  longTripEndDate,
  type HomeSearchState,
} from "@/lib/home-search";

type LandingNavSearchProps = {
  search: HomeSearchState;
  pickupAgencies: VehiclePickupLocation[];
  pickupAgenciesLoading: boolean;
  onSearchChange: (patch: Partial<HomeSearchState>) => void;
  onSearch: () => void;
  variant?: "hero" | "compact";
};

const TRIP_TABS = ["Aller-retour", "Longue durée", "Entreprise"];

export function LandingNavSearch({
  search,
  pickupAgencies,
  pickupAgenciesLoading,
  onSearchChange,
  onSearch,
  variant = "hero",
}: LandingNavSearchProps) {
  const minDate = new Date().toISOString().split("T")[0];
  const isCompact = variant === "compact";

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    onSearch();
  }

  function handleTabChange(index: number) {
    onSearchChange({ tripType: index });
    if (index === 1 && search.startDate) {
      onSearchChange({ tripType: index, endDate: longTripEndDate(search.startDate) });
    }
  }

  return (
    <aside className={isCompact ? undefined : "hero-search-panel"}>
      <form
        id="search-section"
        className={`hero-search-card${isCompact ? " hero-search-card--compact" : ""}`}
        onSubmit={handleSubmit}
        aria-label="Rechercher un véhicule"
      >
        {!isCompact ? (
          <div className="hero-search-card__head">
            <p className="hero-search-card__label">Réservation</p>
            <h2 id="home-search-heading" className="hero-search-card__title">
              Trouvez votre véhicule
            </h2>
          </div>
        ) : null}

        {!isCompact ? (
          <div className="hero-search-tabs" role="tablist" aria-label="Type de location">
            {TRIP_TABS.map((tab, i) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={search.tripType === i}
                className={`hero-search-tab${search.tripType === i ? " is-active" : ""}`}
                onClick={() => handleTabChange(i)}
              >
                {tab}
              </button>
            ))}
          </div>
        ) : null}

        <div className="hero-search-fields">
          <div
            className={`hero-search-field-row${!isCompact ? " hero-search-field-row--place-category" : ""}`}
          >
            <div className="hero-search-field hero-search-field--pickup">
              <label htmlFor={isCompact ? "nav-pickup-search" : "hero-pickup-search"}>
                <i className="fas fa-map-marker-alt" aria-hidden /> Lieu de prise en charge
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

            {!isCompact ? (
              <div className="hero-search-field hero-search-field--category">
                <label htmlFor="hero-category">
                  <i className="fas fa-car" aria-hidden /> Catégorie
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
            ) : null}
          </div>

          <div className="hero-search-field-row">
            <div className="hero-search-field">
              <label htmlFor={isCompact ? "nav-start-date" : "hero-start-date"}>
                <i className="fas fa-calendar" aria-hidden /> Départ
              </label>
              <input
                id={isCompact ? "nav-start-date" : "hero-start-date"}
                type="date"
                value={search.startDate}
                min={minDate}
                onChange={(e) => {
                  const startDate = e.target.value;
                  const patch: Partial<HomeSearchState> = { startDate };
                  if (search.tripType === 1) patch.endDate = longTripEndDate(startDate);
                  onSearchChange(patch);
                }}
              />
            </div>
            <div className="hero-search-field">
              <label htmlFor={isCompact ? "nav-end-date" : "hero-end-date"}>
                <i className="fas fa-calendar-check" aria-hidden /> Retour
              </label>
              <input
                id={isCompact ? "nav-end-date" : "hero-end-date"}
                type="date"
                value={search.endDate}
                min={search.startDate || minDate}
                disabled={search.tripType === 1}
                onChange={(e) => onSearchChange({ endDate: e.target.value })}
              />
            </div>
          </div>
        </div>

        <button type="submit" className="btn-search hero-search-submit">
          <i className="fas fa-search" aria-hidden />
          {search.tripType === 2 ? "Demander un devis" : "Rechercher"}
        </button>

        {!isCompact ? (
          <Link href="/recherche" className="hero-search-advanced">
            Recherche avancée <i className="fas fa-arrow-right" aria-hidden />
          </Link>
        ) : null}
      </form>
    </aside>
  );
}
