"use client";

import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";
import {
  defaultEndTimestamp,
  defaultStartTimestamp,
  durationDaysFromRange,
  endDateTimeFromStartAndDays,
  endDateTimeFromStartAndHours,
  isValidDateRange,
  resolveInitialDateTime,
  toIsoFromInput,
} from "@/lib/booking-datetime";
import { formatDateTime, parseDateTimeInput } from "@/lib/format";
import { normalizeVehicleRentalType } from "@/lib/fleet/vehicle-pricing";
import {
  buildBookingContextNotes,
  durationLabel,
  durationHoursLabel,
  formatPickupLabel,
  rentalTypeLabel,
  toPickupLocation,
  travelZoneLabel,
  type AgencyPickupRecord,
  type RentalType,
  type TravelZone,
  type VehiclePickupLocation,
} from "@/lib/booking-options";
import { BookingStepOneForm } from "@/components/bookings/BookingStepOneForm";
import { BookingStepIndicator, BOOKING_STEP_META } from "@/components/bookings/BookingStepIndicator";
import { bookingTextareaClass } from "@/components/bookings/booking-styles";
import type { ReservationFlow } from "@/components/bookings/BookingReservationTypePicker";
import type { BookingKind, RecurrenceFrequency } from "@prisma/client";
import { classifyBookingKind } from "@/lib/booking/reservation-rules";
import {
  confirmationModeLabel,
  getBookingConfirmationMode,
} from "@/lib/booking/reservation-config";
import { BookingPaymentRecap } from "@/components/bookings/BookingPaymentRecap";
import { BookingVehicleBanner } from "@/components/bookings/BookingVehicleBanner";
import { ManualPaymentPanel } from "@/components/payment/ManualPaymentPanel";
import { PaymentMethodPicker } from "@/components/payment/PaymentMethodPicker";
import { startBookingPayment } from "@/lib/payment/client-checkout";
import { isHostedPaymentRedirect, type CheckoutResult, type PaymentMethodId } from "@/lib/payment/types";
import { LegalAcceptanceBlock } from "@/components/legal/LegalAcceptanceBlock";
import { CURRENT_RENTAL_TERMS_VERSION } from "@/lib/legal/versions";

import type { FullBookingQuote } from "@/lib/promotions/types";
import { PromotionCheckoutFields } from "@/components/promotions/PromotionCheckoutFields";
import type { BookingVehicleSnapshot } from "@/lib/booking/vehicle-snapshot";

type Availability = {
  available: boolean;
  totalHours: number;
  hourlyRate: number;
  estimatedPrice: number;
  currency: string;
  breakdown?: FullBookingQuote;
  promotions?: FullBookingQuote["promotions"];
};

type BookingWizardProps = {
  vehicleId: string;
  vehicleName?: string;
  initialStartDate?: string;
  initialEndDate?: string;
  initialPickupCity?: string;
  initialRentalType?: RentalType;
  initialNotes?: string;
  initialVehicle?: BookingVehicleSnapshot | null;
  initialPickupLocations?: VehiclePickupLocation[];
  disabled?: boolean;
  layout?: "card" | "modal";
};

export function BookingWizard({
  vehicleId,
  vehicleName,
  initialStartDate,
  initialEndDate,
  initialPickupCity,
  initialRentalType,
  initialNotes = "",
  initialVehicle = null,
  initialPickupLocations,
  disabled = false,
  layout = "card",
}: BookingWizardProps) {
  const { isSignedIn } = useAuth();
  const startDefault = defaultStartTimestamp();
  const endDefault = defaultEndTimestamp(startDefault);

  const [step, setStep] = useState(1);
  const [startDateTime, setStartDateTime] = useState(() =>
    resolveInitialDateTime(initialStartDate, startDefault),
  );
  const [endDateTime, setEndDateTime] = useState(() =>
    resolveInitialDateTime(initialEndDate, endDefault),
  );
  const [durationDays, setDurationDays] = useState(() =>
    initialStartDate && initialEndDate
      ? durationDaysFromRange(
          resolveInitialDateTime(initialStartDate, startDefault),
          resolveInitialDateTime(initialEndDate, endDefault),
        )
      : 1,
  );
  const [durationHours, setDurationHours] = useState(() =>
    initialRentalType === "horaire" ? 3 : 1,
  );
  const [pickupLocations, setPickupLocations] = useState<VehiclePickupLocation[]>(
    initialPickupLocations ?? [],
  );
  const [pickupLocation, setPickupLocation] = useState<VehiclePickupLocation | null>(null);
  const [pickupLoading, setPickupLoading] = useState(
    !(initialPickupLocations && initialPickupLocations.length > 0),
  );
  const [travelZone, setTravelZone] = useState<TravelZone>("abidjan-intra-muros");
  const presetRentalType =
    initialRentalType === "horaire" || initialRentalType === "journaliere"
      ? initialRentalType
      : initialVehicle?.defaultRentalType
        ? normalizeVehicleRentalType(initialVehicle.defaultRentalType)
        : undefined;
  const [vehicleDefaultRentalType, setVehicleDefaultRentalType] = useState<RentalType | null>(
    presetRentalType ?? null,
  );
  const [vehicleOperatesAbidjan, setVehicleOperatesAbidjan] = useState(
    initialVehicle?.operatesAbidjan ?? true,
  );
  const [vehicleOperatesHorsAbidjan, setVehicleOperatesHorsAbidjan] = useState(
    initialVehicle?.operatesHorsAbidjan ?? false,
  );
  const [rentalType, setRentalType] = useState<RentalType>(
    presetRentalType ?? "journaliere",
  );
  const [notes, setNotes] = useState(initialNotes);
  const [stepError, setStepError] = useState<string | null>(null);
  const [acceptedRentalTerms, setAcceptedRentalTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [vehiclePricePerDay, setVehiclePricePerDay] = useState(initialVehicle?.pricePerDay ?? 0);
  const [vehicleCurrency, setVehicleCurrency] = useState(initialVehicle?.currency ?? "XOF");
  const [vehicleBrand, setVehicleBrand] = useState(initialVehicle?.brand ?? "");
  const [vehicleModel, setVehicleModel] = useState(initialVehicle?.model ?? "");
  const [vehicleCategory, setVehicleCategory] = useState(initialVehicle?.category ?? "");
  const [vehicleImageUrl, setVehicleImageUrl] = useState<string | null>(
    initialVehicle?.imageUrl ?? null,
  );
  const [vehicleMetaLoading, setVehicleMetaLoading] = useState(!initialVehicle);
  const [reservationFlow, setReservationFlow] = useState<ReservationFlow>("standard");
  const [groupSize, setGroupSize] = useState(4);
  const [frequency, setFrequency] = useState<RecurrenceFrequency>("weekly");
  const [occurrenceCount, setOccurrenceCount] = useState(4);
  const [detectedKind, setDetectedKind] = useState<BookingKind | null>(null);
  const [paymentMethodId, setPaymentMethodId] = useState<PaymentMethodId>("card_visa");
  const [manualPayment, setManualPayment] = useState<Extract<CheckoutResult, { type: "manual" }> | null>(
    null,
  );
  const [promoCode, setPromoCode] = useState("");
  const [pointsToRedeem, setPointsToRedeem] = useState(0);
  const [quoteBreakdown, setQuoteBreakdown] = useState<FullBookingQuote | null>(null);

  const confirmationMode = getBookingConfirmationMode();
  const isModal = layout === "modal";
  const primaryBtnClass = isModal ? "btn-modal-primary booking-btn-primary" : "booking-btn-primary";
  const secondaryBtnClass = isModal ? "btn-modal-secondary booking-btn-secondary" : "booking-btn-secondary";
  const stepCount = BOOKING_STEP_META.length;

  useEffect(() => {
    setStartDateTime(resolveInitialDateTime(initialStartDate, startDefault));
    setEndDateTime(resolveInitialDateTime(initialEndDate, endDefault));
    setDurationDays(
      initialStartDate && initialEndDate
        ? durationDaysFromRange(
            resolveInitialDateTime(initialStartDate, startDefault),
            resolveInitialDateTime(initialEndDate, endDefault),
          )
        : 1,
    );
    setDurationHours(1);
    setNotes(initialNotes);
    setPickupLocation(null);
    setPickupLocations([]);
    setPickupLoading(true);
    setStep(1);
    setStepError(null);
    setMessage(null);
    setAvailability(null);
    setVehiclePricePerDay(0);
    setVehicleCurrency("XOF");
    setVehicleBrand("");
    setVehicleModel("");
    setVehicleCategory("");
    setVehicleImageUrl(null);
    setVehicleMetaLoading(true);
  }, [vehicleId, initialStartDate, initialEndDate, initialNotes]);

  useEffect(() => {
    let cancelled = false;
    setPickupLoading(true);
    setPickupLocation(null);
    if (!initialPickupLocations?.length) {
      setPickupLocations([]);
    }

    function resolveDefaultPickup(
      locations: VehiclePickupLocation[],
      agency?: AgencyPickupRecord | null,
    ): VehiclePickupLocation | null {
      if (agency) {
        return (
          locations.find((loc) => loc.id === agency.id) ?? toPickupLocation(agency)
        );
      }
      if (initialPickupCity) {
        const city = initialPickupCity.trim().toLowerCase();
        const byCity = locations.find((loc) => loc.city.toLowerCase() === city);
        if (byCity) return byCity;
      }
      return locations[0] ?? null;
    }

    async function loadPickupData() {
      try {
        const hasPrefetched =
          Boolean(initialVehicle) &&
          Boolean(initialPickupLocations && initialPickupLocations.length > 0);

        if (hasPrefetched && initialVehicle && initialPickupLocations) {
          const defaultPickup = resolveDefaultPickup(
            initialPickupLocations,
            initialVehicle.agency,
          );
          if (!cancelled) {
            setPickupLocations(initialPickupLocations);
            setPickupLocation(defaultPickup);
          }
          return;
        }

        setVehicleMetaLoading(true);
        const [agenciesRes, vehicleRes] = await Promise.all([
          fetch("/api/agencies/pickup"),
          initialVehicle ? Promise.resolve(null) : fetch(`/api/vehicles/${vehicleId}`),
        ]);

        if (!agenciesRes.ok) throw new Error("Points de départ indisponibles");

        const agencies = (await agenciesRes.json()) as AgencyPickupRecord[];
        const locations = agencies.map(toPickupLocation);

        let defaultPickup: VehiclePickupLocation | null = null;
        let agencyRecord: AgencyPickupRecord | null = initialVehicle?.agency ?? null;

        if (vehicleRes) {
          if (vehicleRes.ok) {
            const vehicle = (await vehicleRes.json()) as {
              brand?: string;
              model?: string;
              category?: string;
              imageUrl?: string | null;
              agency?: AgencyPickupRecord;
              pricePerDay?: number;
              currency?: string;
              defaultRentalType?: string;
              operatesAbidjan?: boolean;
              operatesHorsAbidjan?: boolean;
            };
            if (!cancelled) {
              setVehicleBrand(vehicle.brand ?? "");
              setVehicleModel(vehicle.model ?? "");
              setVehicleCategory(vehicle.category ?? "");
              setVehicleImageUrl(vehicle.imageUrl ?? null);
              setVehiclePricePerDay(vehicle.pricePerDay ?? 0);
              setVehicleCurrency(vehicle.currency ?? "XOF");
              setVehicleOperatesAbidjan(vehicle.operatesAbidjan ?? true);
              setVehicleOperatesHorsAbidjan(vehicle.operatesHorsAbidjan ?? false);
              const vehicleRental = normalizeVehicleRentalType(vehicle.defaultRentalType);
              setVehicleDefaultRentalType(vehicleRental);
              if (
                initialRentalType !== "horaire" &&
                initialRentalType !== "journaliere"
              ) {
                setRentalType(vehicleRental);
                setDurationHours(vehicleRental === "horaire" ? 3 : 1);
              }
            }
            agencyRecord = vehicle.agency ?? null;
          }
        }

        defaultPickup = resolveDefaultPickup(locations, agencyRecord);

        if (!cancelled) {
          setPickupLocations(locations);
          setPickupLocation(defaultPickup);
        }
      } catch {
        if (!cancelled) {
          setPickupLocations([]);
          setPickupLocation(null);
        }
      } finally {
        if (!cancelled) {
          setPickupLoading(false);
          setVehicleMetaLoading(false);
        }
      }
    }

    void loadPickupData();
    return () => {
      cancelled = true;
    };
  }, [vehicleId, initialPickupCity, initialVehicle, initialPickupLocations]);

  useEffect(() => {
    if (rentalType === "horaire") {
      setEndDateTime(endDateTimeFromStartAndHours(startDateTime, durationHours));
    } else {
      setEndDateTime(endDateTimeFromStartAndDays(startDateTime, durationDays));
    }
  }, [startDateTime, durationDays, durationHours, rentalType]);

  useEffect(() => {
    if (!startDateTime) return;
    const start = new Date(toIsoFromInput(startDateTime));
    if (!Number.isNaN(start.getTime())) {
      setDetectedKind(classifyBookingKind(start));
    }
  }, [startDateTime]);

  async function checkAvailability() {
    setCheckingAvailability(true);
    setStepError(null);
    try {
      const result = await apiFetch<Availability>("/api/bookings/availability", {
        method: "POST",
        body: JSON.stringify({
          vehicleId,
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
          pointsToRedeem: pointsToRedeem > 0 ? pointsToRedeem : undefined,
        }),
      });
      setAvailability(result);
      setQuoteBreakdown(result.breakdown ?? null);
      if (!result.available) {
        const msg = "Ce véhicule n'est pas disponible sur cette période.";
        toast.error(msg);
        setStepError(msg);
        return false;
      }
      return true;
    } catch (error) {
      const msg = toastOnError(error, "Impossible de vérifier la disponibilité");
      setStepError(msg);
      setAvailability(null);
      return false;
    } finally {
      setCheckingAvailability(false);
    }
  }

  async function goNext() {
    setStepError(null);

    if (step === 1) {
      if (!pickupLocation) {
        const msg = "Choisissez un point de départ dans la recherche.";
        toast.error(msg);
        setStepError(msg);
        return;
      }
      if (!startDateTime.includes("T") || !startDateTime.slice(0, 10)) {
        const msg = "Indiquez une date de départ.";
        toast.error(msg);
        setStepError(msg);
        return;
      }
      if (!isValidDateRange(startDateTime, endDateTime)) {
        const msg = "La durée sélectionnée est invalide.";
        toast.error(msg);
        setStepError(msg);
        return;
      }
      if (rentalType === "horaire" && durationHours < 1) {
        const msg = "Indiquez au moins 1 heure.";
        toast.error(msg);
        setStepError(msg);
        return;
      }
      if (rentalType === "horaire" && durationHours > 168) {
        const msg = "Le nombre d'heures ne peut pas dépasser 168.";
        toast.error(msg);
        setStepError(msg);
        return;
      }
      if (rentalType === "journaliere" && durationDays < 1) {
        const msg = "Indiquez au moins 1 jour.";
        toast.error(msg);
        setStepError(msg);
        return;
      }
      if (rentalType === "journaliere" && durationDays > 365) {
        const msg = "Le nombre de jours ne peut pas dépasser 365.";
        toast.error(msg);
        setStepError(msg);
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      const ok = await checkAvailability();
      if (ok) setStep(3);
      return;
    }

    if (step === 3) {
      setStep(4);
    }
  }

  function goBack() {
    setStepError(null);
    setStep((s) => Math.max(1, s - 1));
  }

  async function handlePay() {
    if (!acceptedRentalTerms) {
      const msg = "Vous devez accepter les conditions de location avant de payer.";
      setTermsError(true);
      toast.error(msg);
      setMessage(msg);
      return;
    }
    if (!pickupLocation) {
      const msg = "La localisation du véhicule est requise pour finaliser la réservation.";
      toast.error(msg);
      setMessage(msg);
      return;
    }
    setTermsError(false);
    setLoading(true);
    setMessage(null);
    try {
      const notesPayload = buildBookingContextNotes({
        pickupLocation,
        travelZone,
        rentalType,
        durationDays,
        durationHours,
        extraNotes: notes,
      });

      if (reservationFlow === "recurring") {
        const recurring = await apiFetch<{ seriesId: string; count: number }>(
          "/api/bookings/recurring",
          {
            method: "POST",
            body: JSON.stringify({
              vehicleId,
              startDate: toIsoFromInput(startDateTime),
              endDate: toIsoFromInput(endDateTime),
              frequency,
              occurrenceCount,
              rentalType,
              durationDays,
              durationHours,
              pickupNotes: notesPayload,
            }),
          },
        );
        toastOnSuccess("Réservations récurrentes créées.");
        window.location.href = `/compte/reservations?recurring=1&count=${recurring.count}`;
        return;
      }

      const bookingKind: BookingKind =
        reservationFlow === "group" ? "group" : detectedKind ?? "standard";

      const booking = await apiFetch<{
        id: string;
        status: string;
        confirmationType: string;
        autoConfirmed: boolean;
      }>("/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          vehicleId,
          startDate: toIsoFromInput(startDateTime),
          endDate: toIsoFromInput(endDateTime),
          rentalType,
          durationDays,
          durationHours,
          bookingKind,
          groupSize: reservationFlow === "group" ? groupSize : undefined,
          pickupNotes: notesPayload,
          travelZone,
          pickupLabel: pickupLocation?.label,
          pickupAddress: pickupLocation?.address,
          pickupCity: pickupLocation?.city,
          promoCode: promoCode.trim() || undefined,
          pointsToRedeem: pointsToRedeem > 0 ? pointsToRedeem : undefined,
          acceptedTermsVersion: CURRENT_RENTAL_TERMS_VERSION,
        }),
      });

      if (booking.status === "en_attente" && booking.confirmationType === "validated") {
        toastOnSuccess("Réservation enregistrée — en attente de validation.");
        window.location.href = `/compte/reservations?pending=1&id=${booking.id}`;
        return;
      }

      const checkout = await startBookingPayment(booking.id, paymentMethodId);
      if (isHostedPaymentRedirect(checkout)) {
        window.location.href = checkout.url;
        return;
      }
      setManualPayment(checkout);
      setLoading(false);
    } catch (error) {
      setMessage(toastOnError(error, "Erreur lors de la réservation"));
      setLoading(false);
    }
  }

  const stepTitles: Record<number, string> = {
    1: "Définissez votre location",
    2: "Instructions complémentaires",
    3: "Vérifiez votre réservation",
    4: "Finalisez le paiement",
  };

  const stepSubs: Record<number, string> = {
    1: "Point de départ (recherche), zone, type, durée, date et heure de départ.",
    2: "Ajoutez une remarque pour l'agence si nécessaire.",
    3: "Confirmez les informations avant de passer au paiement sécurisé.",
    4: "Cartes, wallets, crypto, virement ou paiement en plusieurs fois.",
  };

  return (
    <div
      className={`booking-wizard min-w-0 ${isModal ? "modal-form" : "booking-wizard--card"}`}
    >
      {!isModal ? (
        <header className="booking-wizard__header">
          <p className="booking-wizard__eyebrow">
            <i className="fas fa-gem" aria-hidden /> Expérience premium
          </p>
          <h2 className="booking-wizard__title">Réserver ce véhicule</h2>
          <p className="booking-wizard__subtitle">
            Parcours guidé en {stepCount} étapes · {confirmationModeLabel(confirmationMode)} · devis
            en temps réel.
          </p>
          <div className="booking-wizard__badges" aria-label="Garanties réservation">
            <span>
              <i className="fas fa-shield-alt" aria-hidden /> Paiement sécurisé
            </span>
            <span>
              <i className="fas fa-clock" aria-hidden /> Confirmation rapide
            </span>
            <span>
              <i className="fas fa-headset" aria-hidden /> Assistance GoRide
            </span>
          </div>
        </header>
      ) : null}

      <BookingVehicleBanner
        brand={vehicleBrand}
        model={vehicleModel}
        category={vehicleCategory}
        imageUrl={vehicleImageUrl}
        displayName={vehicleName}
        pricePerDay={vehiclePricePerDay}
        currency={vehicleCurrency}
        rentalType={vehicleDefaultRentalType ?? rentalType}
        loading={vehicleMetaLoading}
        variant="premium"
      />

      {!isSignedIn ? (
        <div className="booking-auth">
          <p className={isModal ? "modal-notice booking-auth__text" : "booking-auth__text"}>
            Connectez-vous pour démarrer la réservation étape par étape.
          </p>
          <Link href="/sign-in" className={`block w-full text-center ${primaryBtnClass}`}>
            Se connecter pour réserver
          </Link>
          <div className="booking-trust">
            <span>
              <i className="fas fa-lock" aria-hidden /> Paiement sécurisé
            </span>
            <span>
              <i className="fas fa-shield-alt" aria-hidden /> Données protégées
            </span>
          </div>
        </div>
      ) : (
        <>
          <div className={vehicleBrand || vehicleName || vehicleMetaLoading || !isModal ? "mt-5" : ""}>
            <BookingStepIndicator current={step} />
            <div className="booking-step-head">
              <h3 className={isModal ? "booking-step-head__title modal-title" : "booking-step-head__title"}>
                <span className="booking-step-head__icon" aria-hidden>
                  <i className={`fas ${BOOKING_STEP_META[step - 1]?.icon ?? "fa-circle"}`} />
                </span>
                {stepTitles[step]}
              </h3>
              <p className={isModal ? "booking-step-head__sub modal-sub" : "booking-step-head__sub"}>
                {stepSubs[step]}
              </p>
            </div>
          </div>

          {step === 1 ? (
            <div className="booking-step-shell mt-5 space-y-4">
              <BookingStepOneForm
                pickupLocations={pickupLocations}
                pickupLoading={pickupLoading}
                pickupLocation={pickupLocation}
                initialPickupCity={initialPickupCity}
                onPickupLocationChange={setPickupLocation}
                travelZone={travelZone}
                rentalType={rentalType}
                durationDays={durationDays}
                durationHours={durationHours}
                startDateTime={startDateTime}
                onTravelZoneChange={setTravelZone}
                onRentalTypeChange={setRentalType}
                allowedRentalTypes={
                  vehicleDefaultRentalType ? [vehicleDefaultRentalType] : undefined
                }
                operatesAbidjan={vehicleOperatesAbidjan}
                operatesHorsAbidjan={vehicleOperatesHorsAbidjan}
                vehicleId={vehicleId}
                currency={vehicleCurrency}
                onDurationDaysChange={setDurationDays}
                onDurationHoursChange={setDurationHours}
                onStartDateTimeChange={setStartDateTime}
              />
            </div>
          ) : null}

          {step === 2 ? (
            <div className="booking-step-shell mt-5">
              <label className="booking-options-block flex flex-col gap-2 text-sm">
                <span className="booking-section__title">Instructions complémentaires</span>
                <span className="booking-section__desc">Horaires, adresse précise, demandes spéciales…</span>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Ex. livraison à l'hôtel, heure de prise en main…"
                  className={bookingTextareaClass}
                />
              </label>
            </div>
          ) : null}

          {step === 3 && availability ? (
            <div
              className={`booking-recap booking-step-shell mt-5 ${availability.available ? "" : "booking-recap--unavailable"}`}
            >
              <p className="booking-recap__status">
                {availability.available ? "Disponible — prêt à confirmer" : "Indisponible sur cette période"}
              </p>
              <ul className="booking-recap__list">
                <li>
                  <span className="booking-recap__key">Point de départ</span>
                  <span className="booking-recap__val">
                    {pickupLocation ? formatPickupLabel(pickupLocation) : "—"}
                  </span>
                </li>
                <li>
                  <span className="booking-recap__key">Zone</span>
                  <span className="booking-recap__val">{travelZoneLabel(travelZone)}</span>
                </li>
                <li>
                  <span className="booking-recap__key">Type</span>
                  <span className="booking-recap__val">{rentalTypeLabel(rentalType)}</span>
                </li>
                <li>
                  <span className="booking-recap__key">Durée</span>
                  <span className="booking-recap__val">
                    {rentalType === "horaire"
                      ? durationHoursLabel(durationHours)
                      : durationLabel(durationDays)}
                  </span>
                </li>
                <li>
                  <span className="booking-recap__key">Départ</span>
                  <span className="booking-recap__val">
                    {formatDateTime(parseDateTimeInput(startDateTime))}
                  </span>
                </li>
                <li>
                  <span className="booking-recap__key">Retour</span>
                  <span className="booking-recap__val">
                    {formatDateTime(parseDateTimeInput(endDateTime))}
                  </span>
                </li>
                {notes ? (
                  <li>
                    <span className="booking-recap__key">Remarques</span>
                    <span className="booking-recap__val">{notes}</span>
                  </li>
                ) : null}
              </ul>
              {vehiclePricePerDay > 0 ? (
                <div className="mt-4">
                  <BookingPaymentRecap
                    rentalType={rentalType}
                    pricePerDay={vehiclePricePerDay}
                    currency={vehicleCurrency}
                    durationHours={durationHours}
                    durationDays={durationDays}
                    dynamicBreakdown={quoteBreakdown ?? availability?.breakdown ?? undefined}
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 4 ? (
            <div className="booking-step-shell mt-5 space-y-4">
              {vehiclePricePerDay > 0 ? (
                <BookingPaymentRecap
                  rentalType={rentalType}
                  pricePerDay={vehiclePricePerDay}
                  currency={vehicleCurrency}
                  durationHours={durationHours}
                  durationDays={durationDays}
                  title="Montant de l'acompte"
                  dynamicBreakdown={quoteBreakdown ?? availability?.breakdown ?? undefined}
                />
              ) : null}
              <PromotionCheckoutFields
                bookingSubtotal={quoteBreakdown?.subtotalBeforePromotions ?? availability?.breakdown?.subtotalBeforePromotions ?? 0}
                promoCode={promoCode}
                onPromoCodeChange={setPromoCode}
                pointsToRedeem={pointsToRedeem}
                onPointsToRedeemChange={setPointsToRedeem}
                disabled={loading}
              />
              {manualPayment ? (
                <ManualPaymentPanel instructions={manualPayment.instructions} />
              ) : (
                <div className="booking-payment-methods">
                  <h3 className="booking-payment-methods__title">Moyen de paiement</h3>
                  <p className="booking-payment-methods__hint">
                    Wave, Orange Money ou cartes bancaires via Stripe.
                  </p>
                  <PaymentMethodPicker
                    value={paymentMethodId}
                    onChange={setPaymentMethodId}
                    disabled={loading}
                  />
                </div>
              )}
              <LegalAcceptanceBlock
                checked={acceptedRentalTerms}
                onChange={(v) => {
                  setAcceptedRentalTerms(v);
                  if (v) setTermsError(false);
                }}
                showError={termsError}
              />
            </div>
          ) : null}

          {stepError ? (
            <p className={`booking-error ${isModal ? "modal-error" : ""}`}>{stepError}</p>
          ) : null}

          {message ? (
            <p className={`booking-error ${isModal ? "modal-error" : ""}`}>{message}</p>
          ) : null}

          <div className="booking-wizard__actions mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            {step > 1 ? (
              <button type="button" className={`w-full sm:w-auto ${secondaryBtnClass}`} onClick={goBack}>
                Retour
              </button>
            ) : (
              <span className="hidden sm:block" />
            )}

            {step < 4 ? (
              <button
                type="button"
                className={`w-full sm:w-auto sm:min-w-40 ${primaryBtnClass}`}
                disabled={disabled || checkingAvailability}
                onClick={() => void goNext()}
              >
                {checkingAvailability ? "Vérification…" : "Continuer"}
              </button>
            ) : manualPayment ? (
              <a
                href={manualPayment.redirectUrl}
                className={`w-full sm:w-auto sm:min-w-40 text-center ${primaryBtnClass}`}
              >
                Voir ma réservation
              </a>
            ) : (
              <button
                type="button"
                className={`w-full sm:w-auto sm:min-w-40 ${primaryBtnClass}`}
                disabled={
                  loading || disabled || !availability?.available || !acceptedRentalTerms
                }
                onClick={() => void handlePay()}
              >
                {loading ? "Traitement…" : "Confirmer et payer l'acompte"}
              </button>
            )}
          </div>

          {step === 4 && !manualPayment ? (
            <p className={isModal ? "booking-footnote modal-footnote" : "booking-footnote"}>
              <i className="fas fa-lock" aria-hidden /> Wave &amp; Orange Money (XOF) · cartes sécurisées
              Stripe.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
