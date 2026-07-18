"use client";

import Link from "next/link";
import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import { PickupLocationSearch } from "@/components/bookings/PickupLocationSearch";
import type { VehiclePickupLocation } from "@/lib/booking-options";
import { formatCategory, formatFuel, formatVehicleListingPrice } from "@/lib/format";
import { normalizeVehicleRentalType } from "@/lib/fleet/vehicle-pricing";
import {
  CATEGORY_OPTIONS,
  buildVehicleDetailUrl,
  longTripEndDate,
  type FleetPill,
  type HomeSearchState,
} from "@/lib/home-search";
import { LandingVehicleImage } from "./LandingVehicleImage";
import { SmartSearchResults } from "./SmartSearchResults";
import { SmartSearchTools } from "@/components/search/SmartSearchTools";
import { SectionHeader } from "./SectionHeader";

type SearchSectionProps = {
  search: HomeSearchState;
  pickupAgencies: VehiclePickupLocation[];
  pickupAgenciesLoading: boolean;
  previewVehicles: VehicleListItem[] | null;
  previewLoading: boolean;
  onSearchChange: (patch: Partial<HomeSearchState>) => void;
  onSearch: () => void;
  onViewFleet: () => void;
};

export function SearchSection({
  search,
  pickupAgencies,
  pickupAgenciesLoading,
  previewVehicles,
  previewLoading,
  onSearchChange,
  onSearch,
  onViewFleet,
}: SearchSectionProps) {
  const tabs = ["Aller-retour", "Longue durée", "Entreprise"];

  function handleTabChange(index: number) {
    onSearchChange({ tripType: index });
    if (index === 1 && search.startDate) {
      onSearchChange({ tripType: index, endDate: longTripEndDate(search.startDate) });
    }
  }

  return (
    <div id="search-section" className="search-section-wrap search-section-wrap--lead">
      <div className="search-card">
        <div className="search-card-accent" />
        <SectionHeader
          label="Recherche intelligente"
          title="Trouvez votre véhicule"
          className="search-section-header"
        />
        <div className="search-tabs">
          {tabs.map((tab, i) => (
            <button
              key={tab}
              type="button"
              className={`tab ${search.tripType === i ? "active" : ""}`}
              onClick={() => handleTabChange(i)}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="search-grid">
          <div className="search-grid-place-category">
            <div className="search-field search-field--pickup">
              <label htmlFor="home-pickup-search">
                <i className="fas fa-map-marker-alt" /> Lieu de prise en charge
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
            <div className="search-field">
              <label><i className="fas fa-car" /> Catégorie</label>
              <select value={search.category} onChange={(e) => onSearchChange({ category: e.target.value })}>
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value || "all"} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="search-grid-filters">
            <div className="search-field">
              <label><i className="fas fa-calendar" /> Date de départ</label>
              <input
                type="date"
                value={search.startDate}
                min={new Date().toISOString().split("T")[0]}
                onChange={(e) => {
                  const startDate = e.target.value;
                  const patch: Partial<HomeSearchState> = { startDate };
                  if (search.tripType === 1) patch.endDate = longTripEndDate(startDate);
                  onSearchChange(patch);
                }}
              />
            </div>
            <div className="search-field">
              <label><i className="fas fa-calendar-check" /> Date de retour</label>
              <input
                type="date"
                value={search.endDate}
                min={search.startDate || undefined}
                disabled={search.tripType === 1}
                onChange={(e) => onSearchChange({ endDate: e.target.value })}
              />
            </div>
          </div>
          <button type="button" className="btn-search" onClick={onSearch}>
            <i className="fas fa-search" />
            {search.tripType === 2 ? "Demander un devis" : "Rechercher"}
          </button>
        </div>
        <div className="search-tools-row">
          <SmartSearchTools
            variant="landing"
            extraCities={pickupAgencies.map((a) => a.city).filter(Boolean)}
            onFilters={(filters) => {
              onSearchChange({
                ...(filters.city ? { city: filters.city, pickupLocation: null } : {}),
                ...(filters.category ? { category: filters.category as string } : {}),
                ...(filters.start ? { startDate: filters.start } : {}),
                ...(filters.end ? { endDate: filters.end } : {}),
              });
              if (search.tripType !== 2) onSearch();
            }}
          />
          <Link href="/recherche" className="search-advanced-link">
            Recherche avancée <i className="fas fa-arrow-right" aria-hidden />
          </Link>
        </div>
        <SmartSearchResults
          vehicles={previewVehicles}
          loading={previewLoading}
          search={search}
          onViewAll={onViewFleet}
        />
      </div>
    </div>
  );
}

function FleetSkeleton() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="car-card car-card--skeleton" aria-hidden>
          <div className="car-img-wrap skeleton-shimmer" />
          <div className="car-body">
            <div className="skeleton-line w-70" />
            <div className="skeleton-line w-40" />
            <div className="skeleton-line w-90" />
          </div>
        </div>
      ))}
    </>
  );
}

type FleetSectionProps = {
  vehicles: VehicleListItem[] | null;
  loading: boolean;
  filter: FleetPill;
  onFilter: (pill: FleetPill) => void;
  search: Pick<HomeSearchState, "startDate" | "endDate" | "city" | "pickupLocation">;
  onReserve: (vehicle: VehicleListItem) => void;
  catalogHref: string;
};

function vehicleBadge(vehicle: VehicleListItem): { label: string; type: string } | null {
  if (vehicle.category === "electrique") return { label: "Écologique", type: "eco" };
  if (vehicle.year >= new Date().getFullYear()) return { label: "Nouveau", type: "new" };
  if (vehicle.features.includes("premium") || vehicle.category === "luxe") {
    return { label: "Populaire", type: "hot" };
  }
  return null;
}

export function FleetSection({
  vehicles,
  loading,
  filter,
  onFilter,
  search,
  onReserve,
  catalogHref,
}: FleetSectionProps) {
  const pills: { id: FleetPill; label: string }[] = [
    { id: "all", label: "Tous" },
    { id: "eco", label: "Économique" },
    { id: "suv", label: "SUV" },
    { id: "luxe", label: "Luxe" },
    { id: "electrique", label: "Électrique" },
  ];

  const displayVehicles = vehicles?.slice(0, 8) ?? null;

  return (
    <section id="fleet" className="section-block section-block--alt">
      <div className="section-shell">
        <div className="fleet-header">
          <SectionHeader
            label="Notre flotte"
            title="Véhicules disponibles"
            catalogHref={catalogHref}
          />
          <div className="filter-pills">
            {pills.map((pill) => (
              <button
                key={pill.id}
                type="button"
                className={`pill ${filter === pill.id ? "active" : ""}`}
                onClick={() => onFilter(pill.id)}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {!loading && displayVehicles && displayVehicles.length === 0 ? (
          <p className="fleet-empty">
            Aucun véhicule ne correspond à vos critères.{" "}
            <Link href={catalogHref}>Voir tout le catalogue</Link>
          </p>
        ) : null}

        <div className="fleet-grid gr-vehicle-grid">
          {loading ? <FleetSkeleton /> : null}
          {!loading
            ? displayVehicles?.map((vehicle) => {
                const name = `${vehicle.brand} ${vehicle.model}`;
                const badge = vehicleBadge(vehicle);
                const detailHref = buildVehicleDetailUrl(vehicle.id, search);
                const rentalType = normalizeVehicleRentalType(vehicle.defaultRentalType);

                return (
                  <article key={vehicle.id} className="car-card">
                    {badge ? (
                      <div className={`car-badge badge-${badge.type}`}>{badge.label}</div>
                    ) : null}
                    <Link href={detailHref} className="car-img-wrap">
                      <LandingVehicleImage
                        brand={vehicle.brand}
                        model={vehicle.model}
                        category={vehicle.category}
                        imageUrl={vehicle.imageUrl}
                        alt={name}
                        sizes="(max-width: 540px) 45vw, (max-width: 1024px) 33vw, 25vw"
                      />
                    </Link>
                    <div className="car-body">
                      <div className="car-name">{name}</div>
                      <div className="car-cat">
                        {formatCategory(vehicle.category)}
                      </div>
                      <div className="car-specs">
                        <div className="spec"><i className="fas fa-users" /> {vehicle.seats} places</div>
                        <div className="spec">
                          <i className="fas fa-gas-pump" /> {formatFuel(vehicle.fuelType)}
                        </div>
                        <div className="spec">
                          <i className="fas fa-cog" />{" "}
                          {vehicle.transmission === "automatique" ? "Auto" : "Manuelle"}
                        </div>
                      </div>
                      <div className="car-footer">
                        <div className="car-price">
                          <div className="price-amount">
                            {formatVehicleListingPrice(vehicle.pricePerDay, rentalType, vehicle.currency)}
                          </div>
                          <div className="price-per">
                            {rentalType === "journaliere" ? "par jour" : "par heure"}
                          </div>
                        </div>
                        <button type="button" className="btn-reserve" onClick={() => onReserve(vehicle)}>
                          Réserver
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            : null}
        </div>

      </div>
    </section>
  );
}
