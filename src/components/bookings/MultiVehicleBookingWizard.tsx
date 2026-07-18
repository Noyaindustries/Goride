"use client";

import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";
import {
  defaultEndTimestamp,
  defaultStartTimestamp,
  endDateTimeFromStartAndDays,
  endDateTimeFromStartAndHours,
  resolveInitialDateTime,
  toIsoFromInput,
} from "@/lib/booking-datetime";
import { formatPrice } from "@/lib/format";
import {
  buildBookingContextNotes,
  toPickupLocation,
  type AgencyPickupRecord,
  type RentalType,
  type TravelZone,
  type VehiclePickupLocation,
} from "@/lib/booking-options";
import { BookingStepOneForm } from "@/components/bookings/BookingStepOneForm";
import { BookingStepIndicator } from "@/components/bookings/BookingStepIndicator";
import { bookingTextareaClass } from "@/components/bookings/booking-styles";
import { CURRENT_RENTAL_TERMS_VERSION } from "@/lib/legal/versions";
import { startBookingGroupPayment } from "@/lib/payment/client-checkout";
import { isHostedPaymentRedirect, type PaymentMethodId } from "@/lib/payment/types";
import { PaymentMethodPicker } from "@/components/payment/PaymentMethodPicker";
import { clearBookingCart, type BookingCartItem } from "@/lib/booking/cart";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import { resolveVehicleImageUrl } from "@/lib/vehicle-images";
import { formatVehicleListingPrice } from "@/lib/format";
import { normalizeVehicleRentalType, rentalPriceUnitLabel } from "@/lib/fleet/vehicle-pricing";

type BatchAvailability = {
  available: boolean;
  vehicles: {
    vehicleId: string;
    label: string;
    available: boolean;
    estimatedPrice: number;
    currency: string;
  }[];
  totalEstimatedPrice: number;
  currency: string;
};

type MultiVehicleBookingWizardProps = {
  items: BookingCartItem[];
};

export function MultiVehicleBookingWizard({ items }: MultiVehicleBookingWizardProps) {
  const { isSignedIn } = useAuth();
  const vehicleIds = useMemo(() => items.map((i) => i.vehicleId), [items]);
  const startDefault = defaultStartTimestamp();
  const endDefault = defaultEndTimestamp(startDefault);

  const [step, setStep] = useState(1);
  const [startDateTime, setStartDateTime] = useState(() =>
    resolveInitialDateTime(undefined, startDefault),
  );
  const [endDateTime, setEndDateTime] = useState(() =>
    resolveInitialDateTime(undefined, endDefault),
  );
  const [durationDays, setDurationDays] = useState(1);
  const [durationHours, setDurationHours] = useState(3);
  const [rentalType, setRentalType] = useState<RentalType>("journaliere");
  const [travelZone, setTravelZone] = useState<TravelZone>("abidjan-intra-muros");
  const [pickupLocations, setPickupLocations] = useState<VehiclePickupLocation[]>([]);
  const [pickupLocation, setPickupLocation] = useState<VehiclePickupLocation | null>(null);
  const [pickupLoading, setPickupLoading] = useState(true);
  const [notes, setNotes] = useState("");
  const [availability, setAvailability] = useState<BatchAvailability | null>(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [acceptedRentalTerms, setAcceptedRentalTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paymentMethodId, setPaymentMethodId] = useState<PaymentMethodId>("card_visa");
  const [promoCode, setPromoCode] = useState("");

  const stepCount = 3;

  useEffect(() => {
    if (items.length > 0) {
      const first = normalizeVehicleRentalType(items[0].defaultRentalType);
      setRentalType(first);
      setDurationHours(first === "horaire" ? 3 : 1);
    }
  }, [items]);

  useEffect(() => {
    if (rentalType === "horaire") {
      setEndDateTime(endDateTimeFromStartAndHours(startDateTime, durationHours));
    } else {
      setEndDateTime(endDateTimeFromStartAndDays(startDateTime, durationDays));
    }
  }, [startDateTime, durationDays, durationHours, rentalType]);

  useEffect(() => {
    let cancelled = false;
    setPickupLoading(true);
    void fetch("/api/agencies/pickup")
      .then((r) => (r.ok ? r.json() : []))
      .then((agencies: AgencyPickupRecord[]) => {
        if (cancelled) return;
        const locations = agencies.map(toPickupLocation);
        setPickupLocations(locations);
        setPickupLocation(locations[0] ?? null);
      })
      .catch(() => {
        if (!cancelled) {
          setPickupLocations([]);
          setPickupLocation(null);
        }
      })
      .finally(() => {
        if (!cancelled) setPickupLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function checkAvailability() {
    setCheckingAvailability(true);
    setStepError(null);
    try {
      const result = await apiFetch<BatchAvailability>("/api/bookings/batch/availability", {
        method: "POST",
        body: JSON.stringify({
          vehicleIds,
          startDate: toIsoFromInput(startDateTime),
          endDate: toIsoFromInput(endDateTime),
          rentalType,
          durationDays,
          durationHours,
          travelZone,
          pickupLabel: pickupLocation?.label,
          pickupAddress: pickupLocation?.address,
          pickupCity: pickupLocation?.city,
          promoCode: promoCode.trim() || undefined,
        }),
      });
      setAvailability(result);
      if (!result.available) {
        const blocked = result.vehicles.filter((v) => !v.available).map((v) => v.label);
        const msg = `Indisponible : ${blocked.join(", ")}`;
        toast.error(msg);
        setStepError(msg);
        return false;
      }
      return true;
    } catch (error) {
      const msg = toastOnError(error, "Vérification impossible");
      setStepError(msg);
      return false;
    } finally {
      setCheckingAvailability(false);
    }
  }

  async function handleConfirm() {
    if (!acceptedRentalTerms) {
      setTermsError(true);
      toast.error("Acceptez les conditions de location.");
      return;
    }
    if (!pickupLocation) {
      toast.error("Choisissez un point de prise en charge.");
      return;
    }
    setLoading(true);
    try {
      const notesPayload = buildBookingContextNotes({
        pickupLocation,
        travelZone,
        rentalType,
        durationDays,
        durationHours,
        extraNotes: notes.trim() || undefined,
      });

      const result = await apiFetch<{
        bookingGroupId: string;
        totalPrice: number;
        bookings: { id: string; status: string; confirmationType: string }[];
      }>("/api/bookings/batch", {
        method: "POST",
        body: JSON.stringify({
          vehicleIds,
          startDate: toIsoFromInput(startDateTime),
          endDate: toIsoFromInput(endDateTime),
          rentalType,
          durationDays,
          durationHours,
          pickupNotes: notesPayload,
          travelZone,
          pickupLabel: pickupLocation.label,
          pickupAddress: pickupLocation.address,
          pickupCity: pickupLocation.city,
          promoCode: promoCode.trim() || undefined,
          acceptedTermsVersion: CURRENT_RENTAL_TERMS_VERSION,
        }),
      });

      clearBookingCart();
      toastOnSuccess(`${result.bookings.length} réservations créées.`);

      const needsValidation = result.bookings.some(
        (b) => b.status === "en_attente" && b.confirmationType === "validated",
      );
      if (needsValidation) {
        window.location.href = `/compte/reservations?group=${result.bookingGroupId}&pending=1`;
        return;
      }

      const checkout = await startBookingGroupPayment(result.bookingGroupId, paymentMethodId);
      if (isHostedPaymentRedirect(checkout)) {
        window.location.href = checkout.url;
        return;
      }
      window.location.href = `/compte/reservations?group=${result.bookingGroupId}&manual_payment=1`;
    } catch (error) {
      toastOnError(error, "Réservation impossible");
    } finally {
      setLoading(false);
    }
  }

  async function goNext() {
    if (step === 1) {
      const ok = await checkAvailability();
      if (ok) setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
    }
  }

  if (!isSignedIn) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
        <p className="text-zinc-600">Connectez-vous pour réserver plusieurs véhicules en une fois.</p>
        <Link href="/sign-in" className="btn btn-gold mt-4 inline-block">
          Se connecter
        </Link>
      </div>
    );
  }

  return (
    <div className="booking-wizard booking-wizard--card min-w-0">
      <header className="booking-wizard__header">
        <p className="booking-wizard__eyebrow">
          <i className="fas fa-layer-group" aria-hidden /> Réservation groupée
        </p>
        <h2 className="booking-wizard__title">{items.length} véhicules sélectionnés</h2>
        <p className="booking-wizard__subtitle">
          Même créneau pour tous les véhicules · un seul paiement d&apos;acompte.
        </p>
      </header>

      <ul className="multi-vehicle-cart-list">
        {items.map((v) => (
          <li key={v.vehicleId} className="multi-vehicle-cart-list__item">
            <div className="multi-vehicle-cart-list__thumb">
              <VehicleImage
                src={resolveVehicleImageUrl(v.brand, v.model, v.category, v.imageUrl)}
                alt=""
              />
            </div>
            <div>
              <strong>
                {v.brand} {v.model}
              </strong>
              <span className="block text-sm text-zinc-500">
                {formatVehicleListingPrice(
                  v.pricePerDay,
                  normalizeVehicleRentalType(v.defaultRentalType),
                  v.currency,
                )}
                {rentalPriceUnitLabel(normalizeVehicleRentalType(v.defaultRentalType))}
              </span>
            </div>
          </li>
        ))}
      </ul>

      <BookingStepIndicator current={step === 1 ? 1 : step === 2 ? 3 : 4} />

      {step === 1 ? (
        <div className="mt-5 space-y-4">
          <BookingStepOneForm
            pickupLocations={pickupLocations}
            pickupLoading={pickupLoading}
            pickupLocation={pickupLocation}
            onPickupLocationChange={setPickupLocation}
            travelZone={travelZone}
            rentalType={rentalType}
            durationDays={durationDays}
            durationHours={durationHours}
            startDateTime={startDateTime}
            onTravelZoneChange={setTravelZone}
            onRentalTypeChange={setRentalType}
            onDurationDaysChange={setDurationDays}
            onDurationHoursChange={setDurationHours}
            onStartDateTimeChange={setStartDateTime}
          />
          <label className="flex flex-col gap-1 text-sm">
            <span>Code promo (optionnel)</span>
            <input
              className="rounded-lg border border-zinc-200 px-3 py-2"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
            />
          </label>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="mt-5 space-y-4">
          {availability ? (
            <ul className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm">
              {availability.vehicles.map((v) => (
                <li key={v.vehicleId} className="flex justify-between py-1">
                  <span>{v.label}</span>
                  <span>{formatPrice(v.estimatedPrice, v.currency)}</span>
                </li>
              ))}
              <li className="flex justify-between border-t border-zinc-200 pt-2 font-semibold">
                <span>Total estimé</span>
                <span>{formatPrice(availability.totalEstimatedPrice, availability.currency)}</span>
              </li>
            </ul>
          ) : null}
          <label className="flex flex-col gap-1 text-sm">
            <span>Remarques (optionnel)</span>
            <textarea
              className={bookingTextareaClass}
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={acceptedRentalTerms}
              onChange={(e) => {
                setAcceptedRentalTerms(e.target.checked);
                setTermsError(false);
              }}
            />
            <span className={termsError ? "text-red-600" : ""}>
              J&apos;accepte les conditions générales de location ({CURRENT_RENTAL_TERMS_VERSION}).
            </span>
          </label>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="mt-5 booking-payment-methods">
          <h3 className="booking-payment-methods__title">Moyen de paiement</h3>
          <p className="booking-payment-methods__hint">
            Wave, Orange Money ou cartes bancaires via Stripe.
          </p>
          <PaymentMethodPicker value={paymentMethodId} onChange={setPaymentMethodId} />
        </div>
      ) : null}

      {stepError ? <p className="mt-3 text-sm text-red-600">{stepError}</p> : null}

      <div className="booking-wizard__actions mt-6 flex flex-wrap gap-3">
        {step > 1 ? (
          <button type="button" className="booking-btn-secondary" onClick={() => setStep((s) => s - 1)}>
            Retour
          </button>
        ) : null}
        {step < stepCount ? (
          <button
            type="button"
            className="booking-btn-primary"
            disabled={checkingAvailability}
            onClick={() => void goNext()}
          >
            {checkingAvailability ? "Vérification…" : "Continuer"}
          </button>
        ) : (
          <button
            type="button"
            className="booking-btn-primary"
            disabled={loading}
            onClick={() => void handleConfirm()}
          >
            {loading ? "Création…" : "Confirmer et payer l'acompte"}
          </button>
        )}
      </div>
    </div>
  );
}
