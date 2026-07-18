"use client";

import { createPortal } from "react-dom";
import { useEffect, useMemo } from "react";
import { FUEL_PACKAGE_LABEL } from "@/lib/booking-options";
import {
  PLATFORM_SETTINGS_SECTIONS,
  PLATFORM_SETTINGS_SECTION_HINTS,
  PLATFORM_SETTINGS_SECTION_LABELS,
  type PlatformEditableConfig,
  type PlatformSettingsSection,
} from "@/lib/admin/platform-settings-editor";
import { BrandingAssetField } from "./BrandingAssetField";

type PlatformSettingsFloatModalProps = {
  open: boolean;
  section: PlatformSettingsSection;
  form: PlatformEditableConfig | null;
  saving: boolean;
  onClose: () => void;
  onSectionChange: (section: PlatformSettingsSection) => void;
  onChange: (form: PlatformEditableConfig) => void;
  onSave: () => void;
};

export function PlatformSettingsFloatModal({
  open,
  section,
  form,
  saving,
  onClose,
  onSectionChange,
  onChange,
  onSave,
}: PlatformSettingsFloatModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const hint = PLATFORM_SETTINGS_SECTION_HINTS[section];

  const identityPreview = useMemo(() => {
    if (!form || section !== "identity") return null;
    return (
      <div className="admin-banner-preview admin-platform-preview">
        {form.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={form.logoUrl} alt="" className="admin-banner-preview__img" />
        ) : (
          <div className="admin-banner-preview__placeholder">
            <i className="fas fa-palette" aria-hidden />
          </div>
        )}
        <div className="admin-banner-preview__body">
          <strong>
            {form.appName || "Nom de l'application"}
            {form.logoAccentText ? (
              <span style={{ opacity: 0.85 }}> · {form.logoAccentText}</span>
            ) : null}
          </strong>
          <p className="card-sub admin-branding-asset__tab-preview">
            Icône onglet :
            {form.faviconUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.faviconUrl} alt="" width={20} height={20} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/goride-icon.svg" alt="" width={20} height={20} />
            )}
            {form.faviconUrl ? "personnalisée" : "par défaut"}
          </p>
        </div>
      </div>
    );
  }, [form, section]);

  if (!open || typeof document === "undefined" || !form) return null;

  const set = <K extends keyof PlatformEditableConfig>(key: K, value: PlatformEditableConfig[K]) => {
    onChange({ ...form, [key]: value });
  };

  return createPortal(
    <div className="admin-float-overlay" role="presentation" onClick={onClose}>
      <div
        className="admin-float-panel admin-float-panel--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="platform-settings-form-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="admin-float-panel__head">
          <div>
            <h2 id="platform-settings-form-title" className="admin-float-panel__title">
              Configurer la plateforme
            </h2>
            <p className="admin-float-panel__sub">
              Choisissez le groupe de paramètres, modifiez les valeurs puis enregistrez.
            </p>
          </div>
          <button type="button" className="admin-float-panel__close" aria-label="Fermer" onClick={onClose}>
            <i className="fas fa-times" aria-hidden />
          </button>
        </header>

        <form
          className="admin-float-form"
          onSubmit={(e) => {
            e.preventDefault();
            onSave();
          }}
        >
          <label className="admin-field">
            <span>Groupe de paramètres</span>
            <select
              className="admin-select"
              value={section}
              onChange={(e) => onSectionChange(e.target.value as PlatformSettingsSection)}
              required
            >
              {PLATFORM_SETTINGS_SECTIONS.map((s) => (
                <option key={s} value={s}>
                  {PLATFORM_SETTINGS_SECTION_LABELS[s]}
                </option>
              ))}
            </select>
          </label>

          {hint ? <p className="admin-float-form__hint">{hint}</p> : null}

          <div className="admin-float-form__grid">
            {section === "identity" ? (
              <>
                <label className="admin-field" style={{ gridColumn: "1 / -1" }}>
                  <span>Nom de l&apos;application</span>
                  <input
                    className="admin-select"
                    value={form.appName}
                    onChange={(e) => set("appName", e.target.value)}
                    required
                  />
                </label>
                <label className="admin-field">
                  <span>Accent logo (texte)</span>
                  <input
                    className="admin-select"
                    value={form.logoAccentText ?? ""}
                    onChange={(e) => set("logoAccentText", e.target.value || null)}
                  />
                </label>
                <BrandingAssetField
                  kind="logo"
                  label="Logo du site"
                  hint="JPEG, PNG ou WebP · 2 Mo max"
                  accept="image/jpeg,image/png,image/webp"
                  value={form.logoUrl}
                  disabled={saving}
                  onChange={(url) => set("logoUrl", url)}
                />
                <BrandingAssetField
                  kind="favicon"
                  label="Icône de l'onglet (favicon)"
                  hint="PNG, WebP, SVG ou ICO · 512 Ko max · affichée dans l'onglet du navigateur"
                  accept="image/png,image/webp,image/jpeg,image/svg+xml,image/x-icon,.ico"
                  value={form.faviconUrl}
                  disabled={saving}
                  onChange={(url) => set("faviconUrl", url)}
                />
              </>
            ) : (
              <>
                <label className="admin-field">
                  <span>Acompte réservation (%)</span>
                  <input
                    className="admin-select"
                    type="number"
                    min={0}
                    max={100}
                    value={form.depositRatePercent}
                    onChange={(e) => set("depositRatePercent", Number(e.target.value))}
                    required
                  />
                </label>
                <label className="admin-field">
                  <span>TVA admin (%)</span>
                  <input
                    className="admin-select"
                    type="number"
                    min={0}
                    max={100}
                    step={0.1}
                    value={form.vatRatePercent}
                    onChange={(e) => set("vatRatePercent", Number(e.target.value))}
                    required
                  />
                </label>
                <label className="admin-field">
                  <span>Devise (ISO)</span>
                  <input
                    className="admin-select"
                    maxLength={3}
                    value={form.currency}
                    onChange={(e) => set("currency", e.target.value.toUpperCase())}
                    required
                  />
                </label>
                <label className="admin-field">
                  <span>{FUEL_PACKAGE_LABEL} / h (FCFA)</span>
                  <input
                    className="admin-select"
                    type="number"
                    min={0}
                    value={form.fuelPackagePerHour}
                    onChange={(e) => set("fuelPackagePerHour", Number(e.target.value))}
                    required
                  />
                </label>
                <label className="admin-field">
                  <span>Chauffeur / heure (FCFA)</span>
                  <input
                    className="admin-select"
                    type="number"
                    min={0}
                    step={1000}
                    value={form.chauffeurPricePerHour}
                    onChange={(e) => set("chauffeurPricePerHour", Number(e.target.value))}
                    required
                  />
                </label>
                <label className="admin-field">
                  <span>Chauffeur / jour (FCFA)</span>
                  <input
                    className="admin-select"
                    type="number"
                    min={0}
                    step={1000}
                    value={form.chauffeurPricePerDay}
                    onChange={(e) => set("chauffeurPricePerDay", Number(e.target.value))}
                    required
                  />
                </label>
                <label className="admin-field">
                  <span>Charges fixes / mois (FCFA)</span>
                  <input
                    className="admin-select"
                    type="number"
                    min={0}
                    value={form.fixedChargesMonthly}
                    onChange={(e) => set("fixedChargesMonthly", Number(e.target.value))}
                    required
                  />
                </label>
                <label className="admin-field">
                  <span>Amortissements / mois (FCFA)</span>
                  <input
                    className="admin-select"
                    type="number"
                    min={0}
                    value={form.amortizationMonthly}
                    onChange={(e) => set("amortizationMonthly", Number(e.target.value))}
                    required
                  />
                </label>
              </>
            )}
          </div>

          {identityPreview}

          <p className="admin-float-form__hint">
            Section : <strong>{PLATFORM_SETTINGS_SECTION_LABELS[section]}</strong>
          </p>

          <div className="admin-float-form__actions">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
              Annuler
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? "Enregistrement…" : "Enregistrer en base"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
