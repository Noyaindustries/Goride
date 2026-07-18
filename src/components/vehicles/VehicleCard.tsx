import Link from "next/link";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import { formatCategory, formatFuel, formatVehicleListingPrice } from "@/lib/format";
import type { RentalType } from "@/lib/booking-options";
import { normalizeVehicleRentalType, rentalPriceUnitLabel } from "@/lib/fleet/vehicle-pricing";
import { AddToCartButton } from "@/components/bookings/AddToCartButton";
import { resolveVehicleImageUrl } from "@/lib/vehicle-images";

export type VehicleListItem = {
  id: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  transmission: string;
  fuelType: string;
  seats: number;
  pricePerDay: number;
  defaultRentalType?: RentalType;
  currency: string;
  fuelLevel: number;
  imageUrl?: string | null;
  features: string[];
  agencyCity: string;
  agencyName?: string;
  availableForDates?: boolean;
  has360?: boolean;
  hasInteriorTour?: boolean;
  operatesAbidjan?: boolean;
  operatesHorsAbidjan?: boolean;
};

type VehicleCardProps = {
  vehicle: VehicleListItem;
  searchParams?: { start?: string; end?: string; city?: string; rentalType?: RentalType };
  hideImageOverlay?: boolean;
  hideEyebrow?: boolean;
};

export function VehicleCard({
  vehicle,
  searchParams,
  hideImageOverlay = false,
  hideEyebrow = false,
}: VehicleCardProps) {
  const imageSrc = resolveVehicleImageUrl(
    vehicle.brand,
    vehicle.model,
    vehicle.category,
    vehicle.imageUrl,
  );

  const params = new URLSearchParams();
  if (searchParams?.start) params.set("start", searchParams.start);
  if (searchParams?.end) params.set("end", searchParams.end);
  if (searchParams?.city) params.set("city", searchParams.city);
  if (searchParams?.rentalType) params.set("rentalType", searchParams.rentalType);
  const qs = params.toString();
  const href = qs ? `/vehicules/${vehicle.id}?${qs}` : `/vehicules/${vehicle.id}`;

  const showAvail = vehicle.availableForDates !== undefined;
  const rentalType = normalizeVehicleRentalType(vehicle.defaultRentalType);
  const displayName = `${vehicle.brand} ${vehicle.model}`;
  const featureTags = vehicle.features.slice(0, 2);

  return (
    <Link
      href={href}
      className={`gr-vehicle-card group ${
        hideImageOverlay ? "gr-vehicle-card--clean-media" : ""
      }`}
    >
      <div className="gr-vehicle-card__media relative h-36 max-[380px]:h-32 sm:h-48 lg:h-52">
        <VehicleImage
          src={imageSrc}
          alt={displayName}
          className="gr-vehicle-card__image transition duration-500 group-hover:scale-105"
        />
        {!hideImageOverlay ? (
          <>
            <span className="gr-vehicle-card__shine" aria-hidden />
            <div className="gr-vehicle-card__topline">
              <span className="gr-vehicle-card__badge gr-vehicle-card__badge--category">
                {formatCategory(vehicle.category)}
              </span>
              {showAvail ? (
                <span
                  className={`gr-vehicle-card__badge ${
                    vehicle.availableForDates
                      ? "gr-vehicle-card__badge--available"
                      : "gr-vehicle-card__badge--unavailable"
                  }`}
                >
                  <i className="fas fa-circle" aria-hidden />{" "}
                  {vehicle.availableForDates ? "Disponible" : "Indisponible"}
                </span>
              ) : (
                <span className="gr-vehicle-card__badge gr-vehicle-card__badge--premium">
                  <i className="fas fa-crown" aria-hidden /> Premium
                </span>
              )}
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
            {(vehicle.has360 || vehicle.hasInteriorTour) && (
              <span className="gr-vehicle-card__tour">
                {vehicle.has360 ? "360°" : ""}
                {vehicle.has360 && vehicle.hasInteriorTour ? " · " : ""}
                {vehicle.hasInteriorTour ? "Visite" : ""}
              </span>
            )}
          </>
        ) : null}
      </div>

      <div className="gr-vehicle-card__body">
        <div className="gr-vehicle-card__header">
          {!hideEyebrow ? (
            <p className="gr-vehicle-card__eyebrow">
              {vehicle.year} · {vehicle.agencyName ?? "GoRide"}
            </p>
          ) : null}
          <h3 className="gr-vehicle-card__title">
            {displayName}
          </h3>
        </div>

        <div className="gr-vehicle-card__specs">
          <span>
            <i className="fas fa-users" aria-hidden /> {vehicle.seats} places
          </span>
          <span>
            <i className="fas fa-gas-pump" aria-hidden /> {formatFuel(vehicle.fuelType)}
          </span>
        </div>

        {featureTags.length > 0 ? (
          <div className="gr-vehicle-card__features">
            {featureTags.map((feature) => (
              <span key={feature}>{feature}</span>
            ))}
          </div>
        ) : null}

        <div className="gr-vehicle-card__footer">
          <div className="gr-vehicle-card__price">
            <span className="gr-vehicle-card__priceLabel">À partir de</span>
            <strong>
              {formatVehicleListingPrice(vehicle.pricePerDay, rentalType, vehicle.currency)}
            </strong>
            <span>
              {rentalPriceUnitLabel(rentalType)}
            </span>
          </div>
          <div className="gr-vehicle-card__actions">
            <AddToCartButton
              vehicle={vehicle}
              compact
              className="gr-vehicle-card__cart"
            />
            <span className="gr-vehicle-card__cta">
              Voir <i className="fas fa-arrow-right" aria-hidden />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
