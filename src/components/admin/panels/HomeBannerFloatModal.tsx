"use client";

import { createPortal } from "react-dom";
import { useEffect, useMemo } from "react";
import {
  HOME_BANNER_PLACEMENTS,
  HOME_BANNER_PLACEMENT_HINTS,
  HOME_BANNER_PLACEMENT_LABELS,
  type HomeBannerPlacement,
} from "@/lib/public/home-banners";
import type { HomeBannerFormRow } from "@/lib/admin/home-banner-editor";

type HomeBannerFloatModalProps = {
  open: boolean;
  row: HomeBannerFormRow | null;
  saving: boolean;
  onClose: () => void;
  onChange: (row: HomeBannerFormRow) => void;
  onSave: () => void;
};

export function HomeBannerFloatModal({
  open,
  row,
  saving,
  onClose,
  onChange,
  onSave,
}: HomeBannerFloatModalProps) {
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

  const placementLabel = row ? HOME_BANNER_PLACEMENT_LABELS[row.placement] : "";
  const hint = row ? HOME_BANNER_PLACEMENT_HINTS[row.placement] : undefined;

  const preview = useMemo(() => {
    if (!row?.title && !row?.imageUrl) return null;
    return (
      <div className="admin-banner-preview">
        {row.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={row.imageUrl} alt="" className="admin-banner-preview__img" />
        ) : (
          <div className="admin-banner-preview__placeholder">
            <i className="fas fa-image" aria-hidden />
          </div>
        )}
        <div className="admin-banner-preview__body">
          <strong>{row.title || "Sans titre"}</strong>
          {row.subtitle ? <p>{row.subtitle}</p> : null}
          {row.linkLabel ? <span className="admin-banner-preview__cta">{row.linkLabel}</span> : null}
        </div>
      </div>
    );
  }, [row]);

  if (!open || typeof document === "undefined" || !row) return null;

  const set = <K extends keyof HomeBannerFormRow>(key: K, value: HomeBannerFormRow[K]) => {
    onChange({ ...row, [key]: value });
  };

  return createPortal(
    <div className="admin-float-overlay" role="presentation" onClick={onClose}>
      <div
        className="admin-float-panel admin-float-panel--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-banner-form-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="admin-float-panel__head">
          <div>
            <h2 id="home-banner-form-title" className="admin-float-panel__title">
              Configurer une bannière
            </h2>
            <p className="admin-float-panel__sub">
              Choisissez l&apos;emplacement sur la page d&apos;accueil, puis renseignez le contenu.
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
            <span>Emplacement sur l&apos;accueil</span>
            <select
              className="admin-select"
              value={row.placement}
              onChange={(e) =>
                onChange({
                  ...row,
                  placement: e.target.value as HomeBannerPlacement,
                })
              }
              required
            >
              {HOME_BANNER_PLACEMENTS.map((p) => (
                <option key={p} value={p}>
                  {HOME_BANNER_PLACEMENT_LABELS[p]}
                </option>
              ))}
            </select>
          </label>

          {hint ? <p className="admin-float-form__hint">{hint}</p> : null}

          <label className="admin-field admin-field--checkbox">
            <input
              type="checkbox"
              checked={row.isActive}
              onChange={(e) => set("isActive", e.target.checked)}
            />
            <span>
              Afficher sur l&apos;accueil
              {!row.isActive ? " (désactivée)" : ""}
            </span>
          </label>

          <div className="admin-float-form__grid">
            <label className="admin-field" style={{ gridColumn: "1 / -1" }}>
              <span>Titre</span>
              <input
                className="admin-select"
                value={row.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="Ex. Offre week-end"
              />
            </label>
            <label className="admin-field" style={{ gridColumn: "1 / -1" }}>
              <span>Sous-titre</span>
              <input
                className="admin-select"
                value={row.subtitle}
                onChange={(e) => set("subtitle", e.target.value)}
              />
            </label>
            <label className="admin-field" style={{ gridColumn: "1 / -1" }}>
              <span>Image (URL)</span>
              <input
                className="admin-select"
                value={row.imageUrl}
                onChange={(e) => set("imageUrl", e.target.value)}
                placeholder="https://…"
              />
            </label>
            <label className="admin-field">
              <span>Lien</span>
              <input
                className="admin-select"
                value={row.linkHref}
                onChange={(e) => set("linkHref", e.target.value)}
                placeholder="/vehicules"
              />
            </label>
            <label className="admin-field">
              <span>Texte du bouton</span>
              <input
                className="admin-select"
                value={row.linkLabel}
                onChange={(e) => set("linkLabel", e.target.value)}
                placeholder="Découvrir"
              />
            </label>
          </div>

          {preview}

          <p className="admin-float-form__hint">
            Emplacement sélectionné : <strong>{placementLabel}</strong>
          </p>

          <div className="admin-float-form__actions">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
              Annuler
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? "Enregistrement…" : "Enregistrer la bannière"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
