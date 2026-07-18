"use client";

import { createPortal } from "react-dom";
import { useEffect, useMemo, useState } from "react";
import type { AdminMaintenanceData, RevisionTrackingRow } from "@/lib/admin/types";
import {
  applyWorkOrderTemplate,
  validateWorkOrderForm,
  WORK_ORDER_TEMPLATES,
  WORK_ORDER_TYPES,
  WORK_ORDER_TYPE_LABELS,
  type WorkOrderFormState,
} from "@/lib/admin/maintenance-form";
import { URGENCY_LABELS } from "@/lib/admin/maintenance-panel-data";

type MaintenancePlanFloatModalProps = {
  open: boolean;
  form: WorkOrderFormState;
  revisions: RevisionTrackingRow[];
  suppliers: AdminMaintenanceData["suppliers"];
  saving: boolean;
  onChange: (next: WorkOrderFormState) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <span className="admin-maint-field-error">{message}</span>;
}

export function MaintenancePlanFloatModal({
  open,
  form,
  revisions,
  suppliers,
  saving,
  onChange,
  onClose,
  onSubmit,
}: MaintenancePlanFloatModalProps) {
  const [touched, setTouched] = useState(false);
  const errors = useMemo(() => validateWorkOrderForm(form), [form]);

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

  const selectedRevision = revisions.find((r) => r.vehicleId === form.vehicleId);

  function set<K extends keyof WorkOrderFormState>(key: K, value: WorkOrderFormState[K]) {
    onChange({ ...form, [key]: value });
  }

  function touchSubmit(e: React.FormEvent) {
    setTouched(true);
    if (Object.keys(validateWorkOrderForm(form)).length > 0) {
      e.preventDefault();
      return;
    }
    onSubmit(e);
  }

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="admin-float-overlay" role="presentation" onClick={() => !saving && onClose()}>
      <div
        className="admin-float-panel admin-float-panel--maint"
        role="dialog"
        aria-modal="true"
        aria-labelledby="maint-plan-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="admin-float-panel__head">
          <div>
            <h2 id="maint-plan-title" className="admin-float-panel__title">
              Planifier une intervention
            </h2>
            <p className="admin-float-panel__sub">
              Ordre de travail, fournisseur, date et passage éventuel du véhicule en maintenance.
            </p>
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

        <form className="admin-float-form admin-maint-plan-form" onSubmit={touchSubmit} noValidate>
          <div className="admin-maint-templates">
            <span className="admin-maint-templates__label">Modèles rapides</span>
            <div className="admin-maint-templates__row">
              {WORK_ORDER_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="admin-maint-template-chip"
                  onClick={() => onChange(applyWorkOrderTemplate(form, t.id))}
                >
                  <i className={`fas ${t.icon}`} aria-hidden />
                  <span className="admin-maint-template-chip__text">
                    <strong>{t.label}</strong>
                    <small>{t.description}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="admin-float-form__grid">
            <label className="admin-field admin-field--full">
              <span>Véhicule *</span>
              <select
                className={`admin-select${touched && errors.vehicleId ? " is-invalid" : ""}`}
                value={form.vehicleId}
                onChange={(e) => set("vehicleId", e.target.value)}
              >
                <option value="">Choisir un véhicule…</option>
                {revisions.map((r) => (
                  <option key={r.vehicleId} value={r.vehicleId}>
                    {r.licensePlate} — {r.label} ({URGENCY_LABELS[r.urgency]})
                  </option>
                ))}
              </select>
              <FieldError message={touched ? errors.vehicleId : undefined} />
            </label>

            <label className="admin-field admin-field--full">
              <span>Titre de l&apos;intervention *</span>
              <input
                className={`admin-select${touched && errors.title ? " is-invalid" : ""}`}
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="Ex. Révision 60 000 km"
                maxLength={120}
              />
              <FieldError message={touched ? errors.title : undefined} />
            </label>

            <label className="admin-field">
              <span>Type *</span>
              <select
                className="admin-select"
                value={form.type}
                onChange={(e) => set("type", e.target.value as WorkOrderFormState["type"])}
              >
                {WORK_ORDER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {WORK_ORDER_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              <span>Date planifiée *</span>
              <input
                className={`admin-select${touched && errors.scheduledAt ? " is-invalid" : ""}`}
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(e) => set("scheduledAt", e.target.value)}
              />
              <FieldError message={touched ? errors.scheduledAt : undefined} />
            </label>

            <label className="admin-field">
              <span>Fournisseur</span>
              <select
                className="admin-select"
                value={form.supplierId}
                onChange={(e) => set("supplierId", e.target.value)}
              >
                <option value="">Atelier interne</option>
                {suppliers
                  .filter((s) => s.isActive)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {s.specialty}
                    </option>
                  ))}
              </select>
            </label>

            <label className="admin-field">
              <span>Coût estimé (FCFA)</span>
              <input
                className={`admin-select${touched && errors.estimatedCost ? " is-invalid" : ""}`}
                type="number"
                min={0}
                step={5000}
                value={form.estimatedCost}
                onChange={(e) => set("estimatedCost", e.target.value)}
                placeholder="Optionnel"
              />
              <FieldError message={touched ? errors.estimatedCost : undefined} />
            </label>

            <label className="admin-field admin-field--full">
              <span>Notes internes</span>
              <textarea
                className="admin-select"
                rows={3}
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="Pièces à commander, contact garage, etc."
                maxLength={500}
              />
            </label>
          </div>

          <label className="admin-maint-toggle">
            <input
              type="checkbox"
              checked={form.setVehicleMaintenance}
              onChange={(e) => set("setVehicleMaintenance", e.target.checked)}
            />
            <span className="admin-maint-toggle__track" aria-hidden />
            <span>
              <strong>Passer le véhicule en maintenance</strong>
              <small>Le véhicule ne sera plus proposé à la location tant que le statut n&apos;est pas rétabli.</small>
            </span>
          </label>

          {selectedRevision ? (
            <aside className="admin-maint-plan-preview" aria-label="Aperçu véhicule">
              <span className="admin-maint-plan-preview__plate">{selectedRevision.licensePlate}</span>
              <p className="admin-maint-plan-preview__name">{selectedRevision.label}</p>
              <p className="admin-maint-plan-preview__meta">
                {selectedRevision.mileage.toLocaleString("fr-FR")} km · {selectedRevision.agencyCity}
              </p>
              {selectedRevision.nextServiceKm != null ? (
                <p className="admin-maint-plan-preview__meta">
                  Prochaine révision : {selectedRevision.nextServiceKm.toLocaleString("fr-FR")} km
                </p>
              ) : null}
              <span className={`admin-maint-plan-preview__urgency admin-maint-plan-preview__urgency--${selectedRevision.urgency}`}>
                {URGENCY_LABELS[selectedRevision.urgency]}
              </span>
            </aside>
          ) : null}

          <div className="admin-float-form__actions">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
              Annuler
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? "Planification…" : "Créer l'ordre de travail"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
