"use client";

import Link from "next/link";
import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import { formatCategory, formatFuel, formatVehicleListingPrice } from "@/lib/format";
import { normalizeVehicleRentalType, rentalPriceUnitLabel } from "@/lib/fleet/vehicle-pricing";
import { buildVehicleDetailUrl, type HomeSearchState } from "@/lib/home-search";
import { LandingVehicleImage } from "./LandingVehicleImage";
import { SectionHeader } from "./SectionHeader";

type HomeVehicleStripProps = {
  id?: string;
  label: string;
  title: string;
  vehicles: VehicleListItem[];
  search: Pick<HomeSearchState, "startDate" | "endDate" | "city" | "pickupLocation">;
  catalogHref?: string;
  onReserve?: (vehicle: VehicleListItem) => void;
};

export function HomeVehicleStrip({
  id,
  label,
  title,
  vehicles,
  search,
  catalogHref,
  onReserve,
}: HomeVehicleStripProps) {
  if (vehicles.length === 0) return null;

  return (
    <section id={id} className="section-block home-curated-strip">
      <div className="section-shell">
        <SectionHeader
          label={label}
          title={title}
          className="home-curated-strip__header"
          catalogHref={catalogHref}
        />
        <div className="home-curated-track gr-vehicle-grid" role="list">
          {vehicles.map((vehicle) => {
            const name = `${vehicle.brand} ${vehicle.model}`;
            const detailHref = buildVehicleDetailUrl(vehicle.id, search);
            const rentalType = normalizeVehicleRentalType(vehicle.defaultRentalType);

            return (
              <article key={vehicle.id} className="home-curated-card" role="listitem">
                <Link href={detailHref} className="home-curated-card__img">
                  <LandingVehicleImage
                    brand={vehicle.brand}
                    model={vehicle.model}
                    category={vehicle.category}
                    imageUrl={vehicle.imageUrl}
                    alt={name}
                    sizes="(max-width: 767px) 50vw, 280px"
                  />
                </Link>
                <div className="home-curated-card__body">
                  <Link href={detailHref} className="home-curated-card__name">
                    {name}
                  </Link>
                  <p className="home-curated-card__meta">
                    {formatCategory(vehicle.category)}
                  </p>
                  <p className="home-curated-card__specs">
                    <span>
                      <i className="fas fa-users" aria-hidden /> {vehicle.seats}
                    </span>
                    <span>
                      <i className="fas fa-gas-pump" aria-hidden /> {formatFuel(vehicle.fuelType)}
                    </span>
                  </p>
                  <div className="home-curated-card__foot">
                    <div>
                      <strong>
                        {formatVehicleListingPrice(vehicle.pricePerDay, rentalType, vehicle.currency)}
                      </strong>
                      <span>{rentalPriceUnitLabel(rentalType)}</span>
                    </div>
                    {onReserve ? (
                      <button type="button" className="btn-reserve btn-reserve--sm" onClick={() => onReserve(vehicle)}>
                        Réserver
                      </button>
                    ) : (
                      <Link href={detailHref} className="btn-reserve btn-reserve--sm">
                        Voir
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
