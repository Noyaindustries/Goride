"use client";

import type { ChauffeurRates } from "@/lib/additional-services/pricing";
import type { ChauffeurRequestDetails, ChauffeurMissionType } from "@/lib/additional-services/types";
import type { RentalType } from "@/lib/booking-options";
import { formatPrice } from "@/lib/format";
import { bookingInputClass, bookingLabelClass, bookingSelectClass, bookingTextareaClass } from "./booking-styles";

const MISSION_TYPES: { value: ChauffeurMissionType; label: string }[] = [
  { value: "transfer", label: "Transfert (point à point)" },
  { value: "airport", label: "Transfert aéroport" },
  { value: "business", label: "Business / réunions" },
  { value: "disposal", label: "Mise à disposition" },
  { value: "event", label: "Événement / mariage" },
];

type Props = {
  enabled: boolean;
  onEnabledChange: (v: boolean) => void;
  details: ChauffeurRequestDetails;
  onDetailsChange: (d: ChauffeurRequestDetails) => void;
  chauffeurRates: ChauffeurRates;
  currency: string;
  rentalType: RentalType;
  durationHours: number;
  billableDays: number;
  disabled?: boolean;
};

function priceLabel(
  rates: ChauffeurRates,
  currency: string,
  rentalType: RentalType,
  durationHours: number,
  billableDays: number,
): string {
  if (rentalType === "horaire") {
    const h = Math.max(1, durationHours);
    return `${formatPrice(rates.pricePerHour, currency)}/h · total ${formatPrice(rates.pricePerHour * h, currency)}`;
  }
  return `${formatPrice(rates.pricePerDay, currency)}/j · total ${formatPrice(rates.pricePerDay * billableDays, currency)}`;
}

export function ChauffeurGoRidePicker({
  enabled,
  onEnabledChange,
  details,
  onDetailsChange,
  chauffeurRates,
  currency,
  rentalType,
  durationHours,
  billableDays,
  disabled,
}: Props) {
  return (
    <section className="booking-chauffeur-block" aria-labelledby="chauffeur-goride-title">
      <div className="booking-chauffeur-block__hero">
        <div className="booking-chauffeur-block__icon" aria-hidden>
          <i className="fas fa-user-tie" />
        </div>
        <div className="booking-chauffeur-block__hero-text">
          <h3 id="chauffeur-goride-title" className="booking-section__title">
            Chauffeur fourni par GoRide
          </h3>
          <p className="booking-section__desc">
            Nos chauffeurs professionnels sont employés ou partenaires certifiés GoRide. Vous ne
            conduisez pas : un chauffeur vous est assigné par nos équipes avant le départ (confirmation
            par SMS ou e-mail).
          </p>
        </div>
        <label className="booking-chauffeur-block__toggle">
          <input
            type="checkbox"
            checked={enabled}
            disabled={disabled}
            onChange={(e) => onEnabledChange(e.target.checked)}
          />
          <span>Ajouter un chauffeur GoRide</span>
        </label>
      </div>

      {enabled ? (
        <div className="booking-chauffeur-block__form">
          <p className="booking-chauffeur-block__price">
            <i className="fas fa-tag" aria-hidden /> Tarif indicatif :{" "}
            <strong>{priceLabel(chauffeurRates, currency, rentalType, durationHours, billableDays)}</strong>
          </p>

          <div className="booking-chauffeur-block__grid">
            <label className="booking-field">
              <span className={bookingLabelClass}>Type de prestation</span>
              <select
                className={bookingSelectClass}
                value={details.missionType}
                disabled={disabled}
                onChange={(e) =>
                  onDetailsChange({
                    ...details,
                    missionType: e.target.value as ChauffeurMissionType,
                  })
                }
              >
                {MISSION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="booking-field">
              <span className={bookingLabelClass}>Nombre de passagers</span>
              <input
                type="number"
                min={1}
                max={8}
                className={bookingInputClass}
                value={details.passengerCount ?? 1}
                disabled={disabled}
                onChange={(e) =>
                  onDetailsChange({
                    ...details,
                    passengerCount: Math.max(1, Number(e.target.value) || 1),
                  })
                }
              />
            </label>

            <label className="booking-field">
              <span className={bookingLabelClass}>Adresse de prise en charge (précisions)</span>
              <input
                className={bookingInputClass}
                placeholder="Hôtel, domicile, hall d'accueil…"
                value={details.pickupDetail ?? ""}
                disabled={disabled}
                onChange={(e) => onDetailsChange({ ...details, pickupDetail: e.target.value })}
              />
            </label>

            <label className="booking-field">
              <span className={bookingLabelClass}>Destination ou itinéraire</span>
              <input
                className={bookingInputClass}
                placeholder="Adresse, quartier, plusieurs arrêts…"
                value={details.destinationDetail ?? ""}
                disabled={disabled}
                onChange={(e) => onDetailsChange({ ...details, destinationDetail: e.target.value })}
              />
            </label>

            <label className="booking-field">
              <span className={bookingLabelClass}>Langue du chauffeur (souhait)</span>
              <select
                className={bookingSelectClass}
                value={details.language ?? "fr"}
                disabled={disabled}
                onChange={(e) => onDetailsChange({ ...details, language: e.target.value })}
              >
                <option value="fr">Français</option>
                <option value="en">Anglais</option>
                <option value="fr-en">Français & anglais</option>
              </select>
            </label>
          </div>

          <label className="booking-field">
            <span className={bookingLabelClass}>Instructions pour le chauffeur</span>
            <textarea
              className={bookingTextareaClass}
              rows={2}
              placeholder="Vol à rejoindre, code d'accès, tenue souhaitée…"
              value={details.notes ?? ""}
              disabled={disabled}
              onChange={(e) => onDetailsChange({ ...details, notes: e.target.value })}
            />
          </label>

          <p className="booking-chauffeur-block__notice">
            <i className="fas fa-circle-info" aria-hidden />
            Le « second conducteur » ne s&apos;applique pas : vous n&apos;êtes pas le conducteur du
            véhicule. L&apos;option « jeune conducteur » concerne uniquement la location sans chauffeur.
          </p>
        </div>
      ) : null}
    </section>
  );
}
