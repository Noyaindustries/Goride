"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DepartureTimePicker } from "@/components/bookings/DepartureTimePicker";
import {
  bookingInputClass,
  bookingLabelClass,
  bookingSelectClass,
} from "@/components/bookings/booking-styles";
import {
  MAX_HOUR,
  MIN_HOUR,
  availableHours,
  coerceAllowedTime,
  combineDateTime,
  firstAllowedTime,
  splitDateTime,
} from "@/lib/booking-datetime";
import { maxAdvanceDateInput } from "@/lib/booking/reservation-rules";
import { PickupLocationSearch } from "@/components/bookings/PickupLocationSearch";
import {
  RENTAL_TYPE_OPTIONS,
  TRAVEL_ZONE_OPTIONS,
  type RentalType,
  type TravelZone,
  type VehiclePickupLocation,
} from "@/lib/booking-options";
import { vehicleSupportsTravelZone } from "@/lib/fleet/service-zones";
import type { TravelZoneOffer } from "@/lib/fleet/travel-zone-offers";
import { formatPrice } from "@/lib/format";

type DurationStepperProps = {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  placeholder: string;
  inputId: string;
};

function DurationStepper({ value, min, max, onChange, placeholder, inputId }: DurationStepperProps) {
  function clamp(next: number) {
    onChange(Math.min(max, Math.max(min, next)));
  }

  return (
    <>
      <MobileDurationStepper value={value} min={min} max={max} onChange={clamp} />
      <input
        id={inputId}
        type="number"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => {
          const parsed = Number.parseInt(e.target.value, 10);
          if (Number.isNaN(parsed)) return;
          clamp(parsed);
        }}
        placeholder={placeholder}
        className={`${bookingInputClass} hidden sm:block`}
        inputMode="numeric"
      />
    </>
  );
}

function MobileDurationStepper({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="booking-stepper sm:hidden">
      <button
        type="button"
        className="booking-stepper__btn"
        aria-label="Diminuer"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <div className="booking-stepper__value">
        <span className="booking-stepper__value-num">{value}</span>
      </div>
      <button
        type="button"
        className="booking-stepper__btn"
        aria-label="Augmenter"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}

type BookingStepOneFormProps = {
  pickupLocations: VehiclePickupLocation[];
  pickupLoading: boolean;
  pickupLocation: VehiclePickupLocation | null;
  initialPickupCity?: string;
  onPickupLocationChange: (location: VehiclePickupLocation) => void;
  travelZone: TravelZone;
  rentalType: RentalType;
  durationDays: number;
  durationHours: number;
  startDateTime: string;
  onTravelZoneChange: (value: TravelZone) => void;
  onRentalTypeChange: (value: RentalType) => void;
  onDurationDaysChange: (value: number) => void;
  onDurationHoursChange: (value: number) => void;
  onStartDateTimeChange: (value: string) => void;
  /** Si défini, seuls ces créneaux sont proposés (ex. créneau du véhicule). */
  allowedRentalTypes?: readonly RentalType[];
  operatesAbidjan?: boolean;
  operatesHorsAbidjan?: boolean;
  vehicleId?: string;
  currency?: string;
};

export function BookingStepOneForm({
  pickupLocations,
  pickupLoading,
  pickupLocation,
  initialPickupCity,
  onPickupLocationChange,
  travelZone,
  rentalType,
  durationDays,
  durationHours,
  startDateTime,
  onTravelZoneChange,
  onRentalTypeChange,
  onDurationDaysChange,
  onDurationHoursChange,
  onStartDateTimeChange,
  allowedRentalTypes,
  operatesAbidjan = true,
  operatesHorsAbidjan = false,
  vehicleId,
  currency = "XOF",
}: BookingStepOneFormProps) {
  const [travelZoneOffers, setTravelZoneOffers] = useState<TravelZoneOffer[]>([]);

  useEffect(() => {
    if (!vehicleId) {
      setTravelZoneOffers([]);
      return;
    }
    const controller = new AbortController();
    void fetch(`/api/vehicles/${vehicleId}/travel-zones`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { zones?: TravelZoneOffer[] } | null) => {
        setTravelZoneOffers(data?.zones ?? []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setTravelZoneOffers([]);
      });
    return () => controller.abort();
  }, [vehicleId]);

  const travelZoneOptions = useMemo(
    () =>
      TRAVEL_ZONE_OPTIONS.filter((opt) =>
        vehicleSupportsTravelZone(
          { operatesAbidjan, operatesHorsAbidjan },
          opt.value,
        ),
      ),
    [operatesAbidjan, operatesHorsAbidjan],
  );

  useEffect(() => {
    const availableOffers = travelZoneOffers.filter((zone) => zone.available);
    if (availableOffers.length > 0) {
      if (!availableOffers.some((zone) => zone.value === travelZone)) {
        onTravelZoneChange(availableOffers[0]!.value);
      }
      return;
    }
    if (!travelZoneOptions.some((o) => o.value === travelZone)) {
      const fallback = travelZoneOptions[0]?.value;
      if (fallback) onTravelZoneChange(fallback);
    }
  }, [travelZone, travelZoneOffers, travelZoneOptions, onTravelZoneChange]);

  const activeTravelZoneOffer = travelZoneOffers.find((zone) => zone.value === travelZone);
  const { date, time } = splitDateTime(startDateTime);
  const minDate = new Date().toISOString().split("T")[0];
  const maxDate = maxAdvanceDateInput();
  const activeTime = date ? coerceAllowedTime(date, time) : time;
  const isHourly = rentalType === "horaire";
  const minDateTimeIso = date && date === minDate ? new Date().toISOString() : undefined;
  const availableHourSlots = useMemo(
    () => (date ? availableHours(date, minDateTimeIso) : []),
    [date, minDateTimeIso],
  );
  const noTimeSlots = Boolean(date) && availableHourSlots.length === 0;
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const timePickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!timePickerOpen) return;
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target as Node;
      if (timePickerRef.current?.contains(target)) return;
      setTimePickerOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [timePickerOpen]);

  function handleRentalTypeChange(value: RentalType) {
    onRentalTypeChange(value);
    if (value === "horaire") onDurationHoursChange(1);
    if (value === "journaliere") onDurationDaysChange(1);
  }

  function updateDate(nextDate: string) {
    const nextMin = nextDate === minDate ? new Date().toISOString() : undefined;
    const nextTime = firstAllowedTime(nextDate, nextMin);
    onStartDateTimeChange(combineDateTime(nextDate, nextTime));
    setTimePickerOpen(false);
  }

  function updateTime(nextTime: string) {
    if (!date) return;
    onStartDateTimeChange(
      combineDateTime(date, coerceAllowedTime(date, nextTime, minDateTimeIso)),
    );
  }

  function handleTimeSelect(nextTime: string) {
    updateTime(nextTime);
    setTimePickerOpen(false);
  }

  return (
    <div className="space-y-5">
      <PickupLocationSearch
        agencies={pickupLocations}
        agenciesLoading={pickupLoading}
        value={pickupLocation}
        onChange={(location) => {
          if (location) onPickupLocationChange(location);
        }}
        initialCity={initialPickupCity}
        variant="premium"
      />

      <label className="flex flex-col gap-2 sm:max-w-md">
        <span className={bookingLabelClass}>
          <i className="fas fa-route" aria-hidden />
          Zone de déplacement
        </span>
        <select
          value={travelZone}
          onChange={(e) => onTravelZoneChange(e.target.value as TravelZone)}
          className={bookingSelectClass}
        >
          {travelZoneOptions.map((opt) => {
            const offer = travelZoneOffers.find((zone) => zone.value === opt.value);
            const priceSuffix =
              offer?.available && offer.dailyPrice != null
                ? ` — ${formatPrice(offer.dailyPrice, currency)}/jour`
                : offer && !offer.available
                  ? " — indisponible"
                  : "";
            return (
              <option key={opt.value} value={opt.value} disabled={offer ? !offer.available : false}>
                {opt.label}
                {priceSuffix}
              </option>
            );
          })}
        </select>
        {activeTravelZoneOffer?.tariffLabel ? (
          <span className="text-xs text-(--bk-muted,#64748b)">{activeTravelZoneOffer.tariffLabel}</span>
        ) : null}
      </label>

      <div className="flex flex-col gap-2 sm:max-w-md">
        <span className={bookingLabelClass}>
          <i className="fas fa-tags" aria-hidden />
          Type de location
        </span>
        <RentalTypeButtons
          rentalType={rentalType}
          onRentalTypeChange={handleRentalTypeChange}
          allowedRentalTypes={allowedRentalTypes}
        />
        <span className="text-xs text-(--bk-muted,#64748b)">
          {allowedRentalTypes?.length === 1
            ? allowedRentalTypes[0] === "horaire"
              ? "Ce véhicule est proposé à l'heure."
              : "Ce véhicule est proposé à la journée."
            : isHourly
              ? "Location à l'heure — vous réglez le nombre d'heures au tarif affiché / h."
              : "Location journalière — vous réglez le nombre de jours au tarif affiché / jour."}
        </span>
      </div>

      <label className="flex flex-col gap-2 sm:max-w-xs">
        <span className={bookingLabelClass}>
          <i className="fas fa-hourglass-half" aria-hidden />
          {isHourly ? "Nombre d'heures" : "Nombre de jours"}
        </span>
        <DurationStepper
          inputId="booking-duration"
          value={isHourly ? durationHours : durationDays}
          min={1}
          max={isHourly ? 168 : 365}
          placeholder={isHourly ? "Ex. 5" : "Ex. 3"}
          onChange={(value) =>
            isHourly ? onDurationHoursChange(value) : onDurationDaysChange(value)
          }
        />
        <span className="text-xs text-(--bk-muted,#64748b)">
          {isHourly ? "Minimum 1 heure, maximum 168 h." : "Minimum 1 jour, maximum 365 jours."}
        </span>
      </label>

      <div className="booking-panel booking-panel--schedule">
        <div className="grid gap-4 sm:grid-cols-2 sm:max-w-2xl">
          <label htmlFor="booking-departure-date" className="flex flex-col gap-2">
            <span className={bookingLabelClass}>
              <i className="fas fa-calendar" aria-hidden />
              Date de départ
            </span>
            <input
              id="booking-departure-date"
              type="date"
              value={date}
              min={minDate}
              max={maxDate}
              onChange={(e) => updateDate(e.target.value)}
              className={bookingInputClass}
            />
          </label>

          <div ref={timePickerRef} className="relative flex flex-col gap-2">
            <span id="booking-departure-time-label" className={bookingLabelClass}>
              <i className="fas fa-clock" aria-hidden />
              Heure de départ
            </span>
            <button
              id="booking-departure-time"
              type="button"
              disabled={!date || noTimeSlots}
              aria-haspopup="dialog"
              aria-labelledby="booking-departure-time-label"
              onClick={() => {
                if (!date || noTimeSlots) return;
                setTimePickerOpen((open) => !open);
              }}
              className={`${bookingInputClass} flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <span className="tabular-nums">{date ? activeTime : "—:—"}</span>
              <i
                className={`fas fa-chevron-down shrink-0 text-xs opacity-50 transition ${timePickerOpen ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
            {timePickerOpen && date && !noTimeSlots ? (
              <div className="absolute left-0 right-0 top-full z-30 mt-1.5 shadow-lg">
                <DepartureTimePicker
                  date={date}
                  value={activeTime}
                  minDateTime={minDateTimeIso}
                  onChange={handleTimeSelect}
                />
              </div>
            ) : null}
          </div>
        </div>
        {!date ? (
          <p className="mt-3 text-xs text-(--bk-muted,#64748b)">
            Choisissez une date pour activer l&apos;heure de départ.
          </p>
        ) : noTimeSlots ? (
          <p className="mt-3 text-xs text-red-600">
            Aucun créneau disponible pour cette date. Choisissez une autre date.
          </p>
        ) : (
          <p className="mt-3 text-xs text-(--bk-muted,#64748b)">
            Créneaux de {String(MIN_HOUR).padStart(2, "0")}h00 à {String(MAX_HOUR).padStart(2, "0")}
            h00, par pas de 5 minutes.
          </p>
        )}
      </div>
    </div>
  );
}

function RentalTypeButtons({
  rentalType,
  onRentalTypeChange,
  allowedRentalTypes,
}: {
  rentalType: RentalType;
  onRentalTypeChange: (value: RentalType) => void;
  allowedRentalTypes?: readonly RentalType[];
}) {
  const options = allowedRentalTypes
    ? RENTAL_TYPE_OPTIONS.filter((opt) => allowedRentalTypes.includes(opt.value))
    : RENTAL_TYPE_OPTIONS;

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Type de location">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onRentalTypeChange(opt.value)}
          className={`booking-pill ${rentalType === opt.value ? "booking-pill--active" : ""}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
