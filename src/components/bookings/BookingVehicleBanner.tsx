"use client";

import { LandingVehicleImage } from "@/components/home/LandingVehicleImage";
import { formatVehicleListingPrice } from "@/lib/format";
import type { RentalType } from "@/lib/booking-options";
import { normalizeVehicleRentalType, rentalPriceUnitLabel } from "@/lib/fleet/vehicle-pricing";

type BookingVehicleBannerProps = {
  brand?: string;
  model?: string;
  category?: string;
  imageUrl?: string | null;
  displayName?: string;
  pricePerDay?: number;
  currency?: string;
  rentalType?: RentalType | null;
  loading?: boolean;
  variant?: "card" | "modal" | "premium";
};

export function BookingVehicleBanner({
  brand = "",
  model = "",
  category = "",
  imageUrl,
  displayName,
  pricePerDay = 0,
  currency = "XOF",
  rentalType,
  loading = false,
  variant = "card",
}: BookingVehicleBannerProps) {
  const name = displayName?.trim() || (brand && model ? `${brand} ${model}` : "");
  if (!name && !loading) return null;

  const isPremium = variant === "premium";
  const isModal = variant === "modal";
  const displayRentalType = normalizeVehicleRentalType(rentalType);
  const priceUnit = rentalPriceUnitLabel(displayRentalType);

  if (isPremium) {
    return (
      <div className="booking-vehicle mt-5">
        <div className="booking-vehicle__thumb">
          {loading || !brand ? (
            <div className="absolute inset-0 animate-pulse bg-white/10" aria-hidden />
          ) : (
            <LandingVehicleImage
              brand={brand}
              model={model}
              category={category}
              imageUrl={imageUrl}
              alt={name || "Véhicule"}
              className="object-cover"
              sizes="88px"
            />
          )}
        </div>
        <div className="booking-vehicle__body">
          <p className="booking-vehicle__label">Véhicule sélectionné</p>
          <p className="booking-vehicle__name">{loading ? "Chargement…" : name}</p>
        </div>
        {pricePerDay > 0 && !loading ? (
          <div className="booking-vehicle__price">
            <span className="booking-vehicle__amount">
              {formatVehicleListingPrice(pricePerDay, displayRentalType, currency)}
            </span>
            <span className="booking-vehicle__unit">{priceUnit}</span>
          </div>
        ) : null}
      </div>
    );
  }

  const shellClass = isModal
    ? "modal-summary modal-summary--with-image"
    : "mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 max-[380px]:gap-2 max-[380px]:p-2.5";

  return (
    <div className={shellClass}>
      <div
        className={`relative shrink-0 overflow-hidden rounded-lg bg-zinc-200 ${
          isModal ? "modal-summary-thumb" : "h-[4.5rem] w-[6.5rem] max-[380px]:h-16 max-[380px]:w-full"
        }`}
      >
        {loading || !brand ? (
          <div className="absolute inset-0 animate-pulse bg-zinc-200" aria-hidden />
        ) : (
          <LandingVehicleImage
            brand={brand}
            model={model}
            category={category}
            imageUrl={imageUrl}
            alt={name || "Véhicule"}
            className="object-cover"
            sizes={isModal ? "96px" : "(max-width: 640px) 96px, 104px"}
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={
            isModal
              ? "modal-summary-label"
              : "text-xs font-medium uppercase tracking-wide text-zinc-500"
          }
        >
          Véhicule
        </p>
        <p
          className={
            isModal
              ? "modal-summary-name truncate"
              : "mt-0.5 truncate font-semibold text-zinc-900"
          }
        >
          {loading ? "Chargement…" : name}
        </p>
      </div>

      {pricePerDay > 0 && !loading ? (
        <div className={isModal ? "modal-summary-price" : "w-full shrink-0 text-left min-[381px]:w-auto min-[381px]:text-right"}>
          <span
            className={
              isModal ? "modal-summary-amount" : "block text-base font-bold text-zinc-900"
            }
          >
            {formatVehicleListingPrice(pricePerDay, displayRentalType, currency)}
          </span>
          <span className={isModal ? "modal-summary-unit" : "text-xs text-zinc-500"}>
            {priceUnit}
          </span>
        </div>
      ) : null}
    </div>
  );
}
