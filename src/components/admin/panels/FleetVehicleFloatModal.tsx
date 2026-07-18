"use client";

import { createPortal } from "react-dom";
import {
  ADMIN_FUEL_TYPES,
  ADMIN_TRANSMISSIONS,
  ADMIN_VEHICLE_RENTAL_TYPES,
  ADMIN_VEHICLE_STATUSES,
} from "@/lib/admin/admin-vehicle-options";
import { useFleetCategories } from "@/hooks/useFleetCategories";
import type { RentalType } from "@/lib/booking-options";
import { HOURS_PER_DAY } from "@/lib/format";
import type { FleetFormAutosaveStatus } from "@/lib/admin/fleet-form-draft";
import { FleetVehiclePhotoPicker } from "./FleetVehiclePhotoPicker";
import { FleetVehicleZoneFields } from "./FleetVehicleZoneFields";

function formatAutosaveTime(date: Date | null): string | null {
  if (!date) return null;
  return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function autosaveStatusLabel(status: FleetFormAutosaveStatus, lastSavedAt: Date | null): string {
  switch (status) {
    case "saving":
      return "Enregistrement…";
    case "saved": {
      const t = formatAutosaveTime(lastSavedAt);
      return t ? `Enregistré à ${t}` : "Enregistré";
    }
    case "error":
      return "Erreur de sauvegarde";
    default:
      return "Modifications non enregistrées sur le serveur";
  }
}

function convertPriceForRentalType(
  price: number | null,
  from: RentalType,
  to: RentalType,
): number | null {
  if (price == null || from === to) return price;
  return to === "journaliere"
    ? Math.round(price * HOURS_PER_DAY)
    : Math.max(1, price / HOURS_PER_DAY);
}

export type FleetVehicleFormState = {
  city: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  transmission: string;
  fuelType: string;
  seats: number;
  doors: number;
  pricePerDay: number;
  mileage: number;
  fuelLevel: number;
  licensePlate: string;
  defaultRentalType: RentalType;
  status: string;
  description: string;
  imageUrls: string[];
  isFeatured: boolean;
  operatesAbidjan: boolean;
  operatesHorsAbidjan: boolean;
  abidjanTariffId: string | null;
  horsAbidjanTariffId: string | null;
  useCustomAbidjanPrice: boolean;
  useCustomHorsAbidjanPrice: boolean;
  customAbidjanPrice: number | null;
  customHorsAbidjanPrice: number | null;
};

type FleetVehicleFloatModalProps = {
  open: boolean;
  title: string;
  editing: boolean;
  isUnpublishedDraft?: boolean;
  loadingEdit: boolean;
  error: string | null;
  form: FleetVehicleFormState;
  saving: boolean;
  formValid: boolean;
  autosaveStatus?: FleetFormAutosaveStatus;
  lastSavedAt?: Date | null;
  onClose: () => void;
  onChange: (next: FleetVehicleFormState) => void;
  onSave?: () => void;
  onDelete?: () => void;
  onSubmit: (e: React.FormEvent) => void;
};

export function FleetVehicleFloatModal({
  open,
  title,
  editing,
  isUnpublishedDraft = false,
  loadingEdit,
  error,
  form,
  saving,
  formValid,
  autosaveStatus = "idle",
  lastSavedAt = null,
  onClose,
  onChange,
  onSave,
  onDelete,
  onSubmit,
}: FleetVehicleFloatModalProps) {
  const { categories } = useFleetCategories(true);

  if (!open || typeof document === "undefined") return null;

  const set = <K extends keyof FleetVehicleFormState>(key: K, value: FleetVehicleFormState[K]) => {
    onChange({ ...form, [key]: value });
  };

  const setPrimaryPrice = (pricePerDay: number) => {
    onChange({
      ...form,
      pricePerDay,
      customAbidjanPrice: form.useCustomAbidjanPrice
        ? pricePerDay
        : form.customAbidjanPrice,
      customHorsAbidjanPrice:
        !form.operatesAbidjan && form.useCustomHorsAbidjanPrice
          ? pricePerDay
          : form.customHorsAbidjanPrice,
    });
  };

  return createPortal(
    <div className="admin-float-overlay" role="presentation" onClick={onClose}>
      <div
        className="admin-float-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fleet-vehicle-form-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="admin-float-panel__head">
          <div>
            <h2 id="fleet-vehicle-form-title" className="admin-float-panel__title">
              {title}
            </h2>
            <p className="admin-float-panel__sub">
              {editing
                ? "Mettez à jour les informations du véhicule."
                : "Nouveau véhicule dans l'inventaire GoRide."}
            </p>
            <p
              className="admin-float-panel__sub"
              style={{ marginTop: "0.35rem", opacity: 0.85 }}
              aria-live="polite"
            >
              <i className="fas fa-cloud-arrow-up" aria-hidden />{" "}
              {autosaveStatusLabel(autosaveStatus, lastSavedAt)}
              {autosaveStatus === "idle" ? " · sauvegarde locale automatique" : null}
            </p>
          </div>
          <button type="button" className="admin-float-panel__close" aria-label="Fermer" onClick={onClose}>
            <i className="fas fa-times" aria-hidden />
          </button>
        </header>

        {loadingEdit ? <p className="admin-float-panel__loading">Chargement du véhicule…</p> : null}
        {error ? <p className="admin-float-panel__error">{error}</p> : null}

        <form className="admin-float-form" onSubmit={onSubmit}>
          <FleetVehiclePhotoPicker
            imageUrls={form.imageUrls}
            disabled={saving || loadingEdit}
            onChange={(imageUrls) => onChange({ ...form, imageUrls })}
          />
          <div className="admin-float-form__grid">
            <label className="admin-field">
              <span>Marque</span>
              <input
                className="admin-select"
                value={form.brand}
                onChange={(e) => set("brand", e.target.value)}
                required
              />
            </label>
            <label className="admin-field">
              <span>Modèle</span>
              <input
                className="admin-select"
                value={form.model}
                onChange={(e) => set("model", e.target.value)}
                required
              />
            </label>
            <label className="admin-field">
              <span>Immatriculation</span>
              <input
                className="admin-select"
                value={form.licensePlate}
                onChange={(e) => set("licensePlate", e.target.value.toUpperCase())}
                required
              />
            </label>
            <label className="admin-field">
              <span>Année</span>
              <input
                className="admin-select"
                type="number"
                min={1995}
                max={new Date().getFullYear() + 1}
                value={form.year}
                onChange={(e) => set("year", Number(e.target.value))}
                required
              />
            </label>
            <label className="admin-field">
              <span>Catégorie</span>
              <select
                className="admin-select"
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Transmission</span>
              <select
                className="admin-select"
                value={form.transmission}
                onChange={(e) => set("transmission", e.target.value)}
              >
                {ADMIN_TRANSMISSIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Carburant</span>
              <select
                className="admin-select"
                value={form.fuelType}
                onChange={(e) => set("fuelType", e.target.value)}
              >
                {ADMIN_FUEL_TYPES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Places</span>
              <input
                className="admin-select"
                type="number"
                min={1}
                max={12}
                value={form.seats}
                onChange={(e) => set("seats", Number(e.target.value))}
              />
            </label>
            <label className="admin-field">
              <span>Portes</span>
              <input
                className="admin-select"
                type="number"
                min={2}
                max={6}
                value={form.doors}
                onChange={(e) => set("doors", Number(e.target.value))}
              />
            </label>
            <FleetVehicleZoneFields
              form={form}
              onChange={onChange}
              defaultRentalType={form.defaultRentalType}
            />

            <label className="admin-field admin-field--full">
              <span>Créneau de location</span>
              <select
                className="admin-select"
                value={form.defaultRentalType}
                onChange={(e) => {
                  const next = e.target.value as RentalType;
                  if (next === form.defaultRentalType) return;
                  const convertedPrice = convertPriceForRentalType(
                    form.pricePerDay,
                    form.defaultRentalType,
                    next,
                  ) ?? form.pricePerDay;
                  onChange({
                    ...form,
                    defaultRentalType: next,
                    pricePerDay: convertedPrice,
                    customAbidjanPrice: convertPriceForRentalType(
                      form.customAbidjanPrice,
                      form.defaultRentalType,
                      next,
                    ),
                    customHorsAbidjanPrice: convertPriceForRentalType(
                      form.customHorsAbidjanPrice,
                      form.defaultRentalType,
                      next,
                    ),
                  });
                }}
              >
                {ADMIN_VEHICLE_RENTAL_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <span className="admin-promo-field-hint">
                Définit l&apos;unité du tarif et le mode proposé aux clients.
              </span>
            </label>
            <label className="admin-field">
              <span>
                {form.defaultRentalType === "journaliere"
                  ? "Tarif / jour (FCFA)"
                  : "Tarif / h (FCFA)"}
              </span>
              <input
                className="admin-select"
                type="number"
                min={1000}
                step={1000}
                value={form.pricePerDay}
                onChange={(e) => setPrimaryPrice(Number(e.target.value))}
                required
              />
              <span className="admin-promo-field-hint">
                {form.defaultRentalType === "journaliere"
                  ? "Ex. 840 000 FCFA / jour (équivalent horaire enregistré automatiquement)."
                  : "Montants par milliers (ex. 35 000, 40 000)."}
              </span>
            </label>
            <label className="admin-field">
              <span>Kilométrage</span>
              <input
                className="admin-select"
                type="number"
                min={0}
                value={form.mileage}
                onChange={(e) => set("mileage", Number(e.target.value))}
              />
            </label>
            <label className="admin-field">
              <span>Carburant %</span>
              <input
                className="admin-select"
                type="number"
                min={0}
                max={100}
                value={form.fuelLevel}
                onChange={(e) => set("fuelLevel", Number(e.target.value))}
              />
            </label>
            <label className="admin-field">
              <span>Statut</span>
              <select
                className="admin-select"
                value={form.status}
                onChange={(e) => set("status", e.target.value)}
              >
                {ADMIN_VEHICLE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field admin-field--full" style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => set("isFeatured", e.target.checked)}
              />
              <span>Mettre en avant sur l&apos;accueil (favori)</span>
            </label>
            <label className="admin-field admin-field--full">
              <span>Description (optionnel)</span>
              <textarea
                className="admin-select"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Notes visibles sur la fiche publique"
                rows={3}
              />
            </label>
          </div>
          <div className="admin-float-form__actions">
            <button type="submit" className="btn btn-gold" disabled={saving || !formValid || loadingEdit}>
              {saving
                ? "…"
                : isUnpublishedDraft
                  ? "Publier le véhicule"
                  : editing
                    ? "Mettre à jour"
                    : "Créer le véhicule"}
            </button>
            {onSave ? (
              <button
                type="button"
                className="btn btn-outline"
                disabled={saving || loadingEdit || autosaveStatus === "saving"}
                onClick={onSave}
              >
                {autosaveStatus === "saving" ? "Sauvegarde…" : "Sauvegarder"}
              </button>
            ) : null}
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Annuler
            </button>
            {editing && onDelete ? (
              <button
                type="button"
                className="btn btn-outline"
                style={{ marginLeft: "auto", color: "var(--danger)" }}
                disabled={saving || loadingEdit}
                onClick={onDelete}
              >
                Supprimer le véhicule
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
