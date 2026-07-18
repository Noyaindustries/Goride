"use client";

import { createPortal } from "react-dom";
import { useEffect, useMemo, useState } from "react";
import type { AdminPromoCampaignRow } from "../admin-types";
import {
  applyPromoTemplate,
  buildPromoPreview,
  defaultFlashEnd,
  generatePromoCode,
  KIND_HINTS,
  PROMO_KINDS,
  PROMO_TEMPLATES,
  type PromoFormState,
  validatePromoForm,
} from "@/lib/admin/promotions-form";
import { KIND_LABELS } from "@/lib/admin/promotions-panel-data";
import { formatDate } from "@/lib/format";

type PromotionsFormProps = {
  open: boolean;
  form: PromoFormState;
  editingId: string | null;
  editingRow: AdminPromoCampaignRow | null;
  saving: boolean;
  onChange: (next: PromoFormState) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <span className="admin-promo-field-error">{message}</span>;
}

export function PromotionsForm({
  open,
  form,
  editingId,
  editingRow,
  saving,
  onChange,
  onSubmit,
  onClose,
}: PromotionsFormProps) {
  const [touched, setTouched] = useState(false);
  const errors = useMemo(() => validatePromoForm(form), [form]);
  const preview = useMemo(() => buildPromoPreview(form), [form]);
  const hasErrors = Object.keys(errors).length > 0;

  useEffect(() => {
    if (!open) {
      setTouched(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, saving]);

  function set<K extends keyof PromoFormState>(key: K, value: PromoFormState[K]) {
    onChange({ ...form, [key]: value });
  }

  function touchSubmit(e: React.FormEvent) {
    setTouched(true);
    if (Object.keys(validatePromoForm(form)).length > 0) {
      e.preventDefault();
      return;
    }
    onSubmit(e);
  }

  function applyTemplate(templateId: string) {
    const template = PROMO_TEMPLATES.find((t) => t.id === templateId);
    if (template) onChange(applyPromoTemplate(form, template));
  }

  function onKindChange(kind: PromoFormState["kind"]) {
    const next: PromoFormState = { ...form, kind };
    if (kind === "flash" && !next.flashEndsAt) {
      next.flashEndsAt = defaultFlashEnd();
    }
    if (kind !== "corporate") {
      next.organizationId = "";
    }
    onChange(next);
  }

  if (!open || typeof document === "undefined") return null;

  const title = editingId ? "Modifier la campagne" : "Nouvelle campagne";
  const subtitle = editingId
    ? "Le code promo ne peut pas être modifié après création."
    : "Modèle, aperçu en direct et validation avant enregistrement.";

  return createPortal(
    <div className="admin-float-overlay" role="presentation" onClick={() => !saving && onClose()}>
      <div
        className="admin-float-panel admin-float-panel--promo"
        role="dialog"
        aria-modal="true"
        aria-labelledby="promo-form-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="admin-float-panel__head">
          <div>
            <h2 id="promo-form-title" className="admin-float-panel__title">
              {title}
            </h2>
            <p className="admin-float-panel__sub">{subtitle}</p>
          </div>
          <button
            type="button"
            className="admin-float-panel__close"
            aria-label="Fermer"
            onClick={onClose}
            disabled={saving}
          >
            <i className="fas fa-times" aria-hidden />
          </button>
        </header>

        <form className="admin-float-form admin-promo-float-form" onSubmit={touchSubmit} noValidate>
          {!editingId ? (
            <div className="admin-promo-templates">
              <span className="admin-promo-templates__label">Modèles rapides</span>
              <div className="admin-promo-templates__row">
                {PROMO_TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="admin-promo-template-chip"
                    onClick={() => applyTemplate(t.id)}
                  >
                    <i className={`fas ${t.icon}`} aria-hidden />
                    <span className="admin-promo-template-chip__text">
                      <strong>{t.label}</strong>
                      <small>{t.description}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="admin-promo-form-layout">
            <div className="admin-promo-form-main">
              <fieldset className="admin-promo-section">
                <legend>
                  <i className="fas fa-tag" aria-hidden /> Identité du code
                </legend>
                <div className="admin-promo-section__grid">
                  <label className="admin-field">
                    <span>Code promo *</span>
                    <div className="admin-promo-code-row">
                      <input
                        className={`admin-select${touched && errors.code ? " is-invalid" : ""}`}
                        value={form.code}
                        onChange={(e) =>
                          set("code", e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))
                        }
                        disabled={Boolean(editingId)}
                        placeholder="FLASH20"
                        maxLength={24}
                        autoComplete="off"
                        aria-invalid={Boolean(touched && errors.code)}
                      />
                      {!editingId ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => set("code", generatePromoCode(form.kind))}
                          title="Générer un code"
                        >
                          <i className="fas fa-dice" aria-hidden />
                        </button>
                      ) : null}
                    </div>
                    <FieldError message={touched ? errors.code : undefined} />
                  </label>

                  <label className="admin-field">
                    <span>Type de campagne *</span>
                    <select
                      className="admin-select"
                      value={form.kind}
                      onChange={(e) => onKindChange(e.target.value as PromoFormState["kind"])}
                    >
                      {PROMO_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {KIND_LABELS[k] ?? k}
                        </option>
                      ))}
                    </select>
                    <span className="admin-promo-field-hint">{KIND_HINTS[form.kind]}</span>
                  </label>

                  <label className="admin-field admin-field--wide">
                    <span>Titre affiché *</span>
                    <input
                      className={`admin-select${touched && errors.title ? " is-invalid" : ""}`}
                      value={form.title}
                      onChange={(e) => set("title", e.target.value)}
                      placeholder="Ex. Bienvenue GoRide −15 %"
                      maxLength={120}
                    />
                    <FieldError message={touched ? errors.title : undefined} />
                  </label>

                  <label className="admin-field admin-field--wide">
                    <span>Description (optionnelle)</span>
                    <textarea
                      className="admin-select admin-promo-textarea"
                      rows={3}
                      value={form.description}
                      onChange={(e) => set("description", e.target.value)}
                      placeholder="Texte visible pour le client lors de l’application du code."
                      maxLength={500}
                    />
                    <span className="admin-promo-field-hint">{form.description.length}/500 caractères</span>
                  </label>
                </div>
              </fieldset>

              <fieldset className="admin-promo-section">
                <legend>
                  <i className="fas fa-percent" aria-hidden /> Remise
                </legend>
                <div className="admin-promo-section__grid">
                  <label className="admin-field">
                    <span>Mode de remise *</span>
                    <select
                      className="admin-select"
                      value={form.discountType}
                      onChange={(e) =>
                        set("discountType", e.target.value as PromoFormState["discountType"])
                      }
                    >
                      <option value="percent">Pourcentage (%)</option>
                      <option value="fixed">Montant fixe (XOF)</option>
                    </select>
                  </label>

                  <label className="admin-field">
                    <span>{form.discountType === "percent" ? "Pourcentage *" : "Montant XOF *"}</span>
                    <input
                      className={`admin-select${touched && errors.discountValue ? " is-invalid" : ""}`}
                      type="number"
                      min={1}
                      max={form.discountType === "percent" ? 100 : undefined}
                      step={form.discountType === "percent" ? 1 : 500}
                      value={form.discountValue}
                      onChange={(e) => set("discountValue", e.target.value)}
                    />
                    <FieldError message={touched ? errors.discountValue : undefined} />
                  </label>

                  {form.discountType === "percent" ? (
                    <label className="admin-field">
                      <span>Plafond de remise (XOF)</span>
                      <input
                        className={`admin-select${touched && errors.maxDiscount ? " is-invalid" : ""}`}
                        type="number"
                        min={0}
                        step={500}
                        value={form.maxDiscount}
                        onChange={(e) => set("maxDiscount", e.target.value)}
                        placeholder="Ex. 25000"
                      />
                      <span className="admin-promo-field-hint">
                        Limite le montant déduit pour les remises en %.
                      </span>
                      <FieldError message={touched ? errors.maxDiscount : undefined} />
                    </label>
                  ) : null}
                </div>
              </fieldset>

              <fieldset className="admin-promo-section">
                <legend>
                  <i className="fas fa-sliders" aria-hidden /> Conditions d&apos;utilisation
                </legend>
                <div className="admin-promo-section__grid">
                  <label className="admin-field">
                    <span>Montant minimum (XOF)</span>
                    <input
                      className={`admin-select${touched && errors.minBookingAmount ? " is-invalid" : ""}`}
                      type="number"
                      min={0}
                      step={1000}
                      value={form.minBookingAmount}
                      onChange={(e) => set("minBookingAmount", e.target.value)}
                      placeholder="Ex. 20000"
                    />
                    <FieldError message={touched ? errors.minBookingAmount : undefined} />
                  </label>

                  <label className="admin-field">
                    <span>Nombre max. d&apos;utilisations</span>
                    <input
                      className={`admin-select${touched && errors.maxRedemptions ? " is-invalid" : ""}`}
                      type="number"
                      min={1}
                      step={1}
                      value={form.maxRedemptions}
                      onChange={(e) => set("maxRedemptions", e.target.value)}
                      placeholder="Illimité si vide"
                    />
                    <FieldError message={touched ? errors.maxRedemptions : undefined} />
                  </label>

                  {form.kind === "corporate" ? (
                    <label className="admin-field admin-field--wide">
                      <span>ID organisation *</span>
                      <input
                        className={`admin-select${touched && errors.organizationId ? " is-invalid" : ""}`}
                        value={form.organizationId}
                        onChange={(e) => set("organizationId", e.target.value.trim())}
                        placeholder="ObjectId MongoDB de l’organisation"
                      />
                      <span className="admin-promo-field-hint">
                        Seuls les membres de cette organisation pourront utiliser le code.
                      </span>
                      <FieldError message={touched ? errors.organizationId : undefined} />
                    </label>
                  ) : null}
                </div>
              </fieldset>

              <fieldset className="admin-promo-section">
                <legend>
                  <i className="fas fa-calendar" aria-hidden /> Validité
                </legend>
                <div className="admin-promo-section__grid">
                  <label className="admin-field">
                    <span>Début de validité</span>
                    <input
                      className="admin-select"
                      type="datetime-local"
                      value={form.validFrom}
                      onChange={(e) => set("validFrom", e.target.value)}
                    />
                    <span className="admin-promo-field-hint">Laisser vide = immédiat.</span>
                  </label>

                  <label className="admin-field">
                    <span>Fin de validité</span>
                    <input
                      className={`admin-select${touched && errors.validUntil ? " is-invalid" : ""}`}
                      type="datetime-local"
                      value={form.validUntil}
                      onChange={(e) => set("validUntil", e.target.value)}
                    />
                    <FieldError message={touched ? errors.validUntil : undefined} />
                  </label>

                  {form.kind === "flash" ? (
                    <label className="admin-field">
                      <span>Fin offre flash *</span>
                      <input
                        className={`admin-select${touched && errors.flashEndsAt ? " is-invalid" : ""}`}
                        type="datetime-local"
                        value={form.flashEndsAt}
                        onChange={(e) => set("flashEndsAt", e.target.value)}
                      />
                      <span className="admin-promo-field-hint">
                        Date limite affichée pour l’urgence flash.
                      </span>
                      <FieldError message={touched ? errors.flashEndsAt : undefined} />
                    </label>
                  ) : null}
                </div>
              </fieldset>

              <label className="admin-promo-toggle">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => set("isActive", e.target.checked)}
                />
                <span className="admin-promo-toggle__track" aria-hidden />
                <span>
                  <strong>Campagne active</strong>
                  <small>Les clients peuvent appliquer ce code si les autres conditions sont remplies.</small>
                </span>
              </label>
            </div>

            <aside className="admin-promo-preview" aria-label="Aperçu de la campagne">
              <span className="admin-promo-preview__label">Aperçu client</span>
              <div className="admin-promo-preview__card">
                <div className="admin-promo-preview__code">{preview.code}</div>
                <p className="admin-promo-preview__title">{preview.title}</p>
                <p className="admin-promo-preview__discount">{preview.discountLabel}</p>
                <span className={`admin-promo-preview__status admin-promo-preview__status--${preview.statusTone}`}>
                  {preview.statusLabel}
                </span>
                <span className="admin-promo-preview__kind">{preview.kindLabel}</span>
                {preview.conditions.length > 0 ? (
                  <ul className="admin-promo-preview__conditions">
                    {preview.conditions.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="admin-promo-preview__muted">Aucune condition supplémentaire</p>
                )}
                {preview.sampleSaving ? (
                  <p className="admin-promo-preview__sample">{preview.sampleSaving}</p>
                ) : null}
              </div>

              {editingRow ? (
                <div className="admin-promo-preview__stats">
                  <h4>Statistiques</h4>
                  <dl>
                    <div>
                      <dt>Utilisations</dt>
                      <dd>
                        {editingRow.redemptionCount}
                        {editingRow.maxRedemptions != null ? ` / ${editingRow.maxRedemptions}` : ""}
                      </dd>
                    </div>
                    <div>
                      <dt>Créée le</dt>
                      <dd>{formatDate(editingRow.createdAt)}</dd>
                    </div>
                    {editingRow.organizationName ? (
                      <div>
                        <dt>Organisation</dt>
                        <dd>{editingRow.organizationName}</dd>
                      </div>
                    ) : null}
                  </dl>
                </div>
              ) : null}
            </aside>
          </div>

          <div className="admin-float-form__actions admin-promo-float-form__actions">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
              Annuler
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? "Enregistrement…" : editingId ? "Mettre à jour" : "Créer la campagne"}
            </button>
            {touched && hasErrors ? (
              <span className="admin-promo-form-warn">Corrigez les champs signalés avant d&apos;enregistrer.</span>
            ) : null}
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
