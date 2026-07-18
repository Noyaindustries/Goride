import Link from "next/link";
import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import { formatCategory, formatFuel, formatVehicleListingPrice } from "@/lib/format";
import { normalizeVehicleRentalType, rentalPriceUnitLabel } from "@/lib/fleet/vehicle-pricing";
import { resolveVehicleImageUrl } from "@/lib/vehicle-images";

type VehicleSearchResultCardProps = {
  vehicle: VehicleListItem;
};

export function VehicleSearchResultCard({ vehicle }: VehicleSearchResultCardProps) {
  const imageSrc = resolveVehicleImageUrl(
    vehicle.brand,
    vehicle.model,
    vehicle.category,
    vehicle.imageUrl,
  );
  const href = `/vehicules/${vehicle.id}`;
  const rentalType = normalizeVehicleRentalType(vehicle.defaultRentalType);
  const displayName = `${vehicle.brand} ${vehicle.model}`;

  return (
    <Link href={href} className="gr-vehicle-card group">
      <div className="gr-vehicle-card__media relative aspect-4/3 w-full">
        <VehicleImage
          src={imageSrc}
          alt={displayName}
          className="gr-vehicle-card__image transition duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
          priority={false}
        />
        <span className="gr-vehicle-card__shine" aria-hidden />
        <div className="gr-vehicle-card__topline">
          <span className="gr-vehicle-card__badge gr-vehicle-card__badge--category">
            {formatCategory(vehicle.category)}
          </span>
          {vehicle.availableForDates === false ? (
            <span className="gr-vehicle-card__badge gr-vehicle-card__badge--unavailable">
              <i className="fas fa-circle" aria-hidden /> Indisponible
            </span>
          ) : vehicle.availableForDates ? (
            <span className="gr-vehicle-card__badge gr-vehicle-card__badge--available">
              <i className="fas fa-circle" aria-hidden /> Disponible
            </span>
          ) : null}
        </div>
        <div className="gr-vehicle-card__mediaFooter">
          <span>
            <i className="fas fa-location-dot" aria-hidden /> {vehicle.agencyCity}
          </span>
          <span>
            <i className="fas fa-calendar-check" aria-hidden />{" "}
            {rentalType === "journaliere" ? "Location jour" : "Location heure"}
          </span>
        </div>
      </div>
      <div className="gr-vehicle-card__body">
        <div className="gr-vehicle-card__header">
          <p className="gr-vehicle-card__eyebrow">{vehicle.year} · GoRide</p>
          <h2 className="gr-vehicle-card__title">{displayName}</h2>
        </div>
        <div className="gr-vehicle-card__specs">
          <span>
            <i className="fas fa-users" aria-hidden /> {vehicle.seats} places
          </span>
          <span>
            <i className="fas fa-gas-pump" aria-hidden /> {formatFuel(vehicle.fuelType)}
          </span>
        </div>
        <div className="gr-vehicle-card__footer">
          <p className="gr-vehicle-card__price">
            <span className="gr-vehicle-card__priceLabel">À partir de</span>
            <strong>{formatVehicleListingPrice(vehicle.pricePerDay, rentalType, vehicle.currency)}</strong>
            <span>{rentalPriceUnitLabel(rentalType)}</span>
          </p>
          <span className="gr-vehicle-card__cta">
            Voir <i className="fas fa-arrow-right" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}
