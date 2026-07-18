"use client";

import Link from "next/link";
import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import { formatVehicleListingPrice } from "@/lib/format";
import { normalizeVehicleRentalType, rentalPriceUnitLabel } from "@/lib/fleet/vehicle-pricing";
import { buildVehicleDetailUrl, type HomeSearchState } from "@/lib/home-search";
import { LandingVehicleImage } from "./LandingVehicleImage";

type SmartSearchResultsProps = {
  vehicles: VehicleListItem[] | null;
  loading: boolean;
  search: Pick<HomeSearchState, "startDate" | "endDate" | "city" | "pickupLocation">;
  onViewAll?: () => void;
};

type ScoredVehicle = VehicleListItem & { relevanceScore?: number };

export function SmartSearchResults({
  vehicles,
  loading,
  search,
  onViewAll,
}: SmartSearchResultsProps) {
  const items = (vehicles as ScoredVehicle[] | null)?.slice(0, 10) ?? [];
  const total = vehicles?.length ?? 0;

  return (
    <div className="search-results" aria-live="polite">
      <div className="search-results-head">
        <p className="search-results-title">
          <i className="fas fa-wand-magic-sparkles" aria-hidden />
          {loading
            ? "Analyse de la flotte…"
            : total > 0
              ? `${total} véhicule${total > 1 ? "s" : ""} correspond${total > 1 ? "ent" : ""}`
              : "Aucun véhicule pour ces critères"}
        </p>
        {!loading && total > 0 && onViewAll ? (
          <button type="button" className="search-results-all" onClick={onViewAll}>
            Voir la flotte <i className="fas fa-arrow-down" aria-hidden />
          </button>
        ) : null}
      </div>

      <div className="search-results-track gr-vehicle-grid" role="list">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="search-result-card search-result-card--skeleton" aria-hidden>
                <div className="search-result-img skeleton-shimmer" />
                <div className="search-result-meta">
                  <span className="skeleton-line w-80" />
                  <span className="skeleton-line w-50" />
                </div>
              </div>
            ))
          : items.map((vehicle) => {
              const name = `${vehicle.brand} ${vehicle.model}`;
              const href = buildVehicleDetailUrl(vehicle.id, search);
              const scored = vehicle as ScoredVehicle;
              const rentalType = normalizeVehicleRentalType(vehicle.defaultRentalType);

              return (
                <Link
                  key={vehicle.id}
                  href={href}
                  className="search-result-card"
                  role="listitem"
                >
                  {scored.relevanceScore != null ? (
                    <span className="search-result-score">{scored.relevanceScore}%</span>
                  ) : null}
                  <div className="search-result-img">
                    <LandingVehicleImage
                      brand={vehicle.brand}
                      model={vehicle.model}
                      category={vehicle.category}
                      imageUrl={vehicle.imageUrl}
                      alt={name}
                      className="search-result-photo"
                      sizes="(max-width: 767px) 50vw, 180px"
                    />
                  </div>
                  <div className="search-result-meta">
                    <span className="search-result-name">{name}</span>
                    <span className="search-result-price">
                      {formatVehicleListingPrice(vehicle.pricePerDay, rentalType, vehicle.currency)}
                      <small>{rentalPriceUnitLabel(rentalType)}</small>
                    </span>
                  </div>
                </Link>
              );
            })}
      </div>

      {!loading && total === 0 ? (
        <p className="search-results-empty">
          Essayez une autre catégorie ou élargissez vos dates.
        </p>
      ) : null}
    </div>
  );
}
