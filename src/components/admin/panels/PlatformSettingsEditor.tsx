"use client";

import { useCallback, useEffect, useState } from "react";
import { FUEL_PACKAGE_LABEL } from "@/lib/booking-options";
import { formatDate } from "@/lib/format";
import {
  OPEN_PLATFORM_SETTINGS_EDITOR_EVENT,
  PLATFORM_SETTINGS_SECTION_LABELS,
  PLATFORM_SETTINGS_SECTIONS,
  type PlatformEditableConfig,
  type PlatformSettingsSection,
} from "@/lib/admin/platform-settings-editor";
import { PlatformSettingsFloatModal } from "./PlatformSettingsFloatModal";

type PlatformSettingsEditorProps = {
  active: boolean;
  form: PlatformEditableConfig | null;
  loading: boolean;
  saving: boolean;
  onFormChange: (form: PlatformEditableConfig) => void;
  onSave: (form: PlatformEditableConfig) => Promise<boolean>;
};

export function PlatformSettingsEditor({
  active,
  form,
  loading,
  saving,
  onFormChange,
  onSave,
}: PlatformSettingsEditorProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSection, setModalSection] = useState<PlatformSettingsSection>("identity");
  const [editorForm, setEditorForm] = useState<PlatformEditableConfig | null>(null);

  const openEditor = useCallback(
    (section?: PlatformSettingsSection) => {
      if (!form) return;
      const target = section ?? "identity";
      setModalSection(target);
      setEditorForm({ ...form });
      setModalOpen(true);
    },
    [form],
  );

  useEffect(() => {
    if (!active) return;
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ section?: PlatformSettingsSection }>).detail;
      openEditor(detail?.section);
    };
    window.addEventListener(OPEN_PLATFORM_SETTINGS_EDITOR_EVENT, handler);
    return () => window.removeEventListener(OPEN_PLATFORM_SETTINGS_EDITOR_EVENT, handler);
  }, [active, openEditor]);

  async function saveEditor() {
    if (!editorForm) return;
    onFormChange(editorForm);
    const ok = await onSave(editorForm);
    if (ok) {
      setModalOpen(false);
      setEditorForm(null);
    }
  }

  if (!form && !loading) return null;

  const identitySummary = form
    ? `${form.appName}${form.logoAccentText ? ` · ${form.logoAccentText}` : ""}`
    : "—";
  const businessSummary = form
    ? `Acompte ${form.depositRatePercent} % · ${form.currency} · Chauffeur ${form.chauffeurPricePerHour.toLocaleString("fr-FR")} FCFA/h`
    : "—";

  return (
    <>
      <div
        id="settings-platform"
        className="card card-elevated admin-settings-section"
        style={{ marginBottom: "1.25rem" }}
      >
        <div className="card-header">
          <div>
            <span className="card-title">Paramètres plateforme</span>
            <span className="card-sub">
              {form?.updatedAt
                ? `Dernière MAJ ${formatDate(form.updatedAt)}${form.updatedByEmail ? ` · ${form.updatedByEmail}` : ""}`
                : loading
                  ? "Chargement…"
                  : "Configuration métier en base"}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => openEditor()}
            disabled={!form || loading}
          >
            <i className="fas fa-pen" aria-hidden /> Modifier les paramètres
          </button>
        </div>

        <div className="admin-banner-list">
          {loading ? <p className="card-sub admin-bookings-empty">Chargement…</p> : null}
          {!loading && form
            ? PLATFORM_SETTINGS_SECTIONS.map((section) => {
                const summary = section === "identity" ? identitySummary : businessSummary;
                const configured = section === "identity" ? Boolean(form.appName.trim()) : true;
                return (
                  <article
                    key={section}
                    id={section === "identity" ? "settings-identity" : "settings-business"}
                    className="admin-banner-list-item admin-settings-section"
                  >
                    <div className="admin-banner-list-item__main">
                      <span className="admin-banner-list-item__placement">
                        {PLATFORM_SETTINGS_SECTION_LABELS[section]}
                      </span>
                      <span className="admin-banner-list-item__title">{summary}</span>
                      {section === "business" ? (
                        <span className="admin-table-sub">
                          {FUEL_PACKAGE_LABEL} {form.fuelPackagePerHour.toLocaleString("fr-FR")} FCFA/h · TVA{" "}
                          {form.vatRatePercent} %
                        </span>
                      ) : (
                        <span className="admin-table-sub">
                          {form.logoUrl ? "Logo personnalisé" : "Logo par défaut"}
                          {" · "}
                          {form.faviconUrl ? "Icône onglet personnalisée" : "Icône onglet par défaut"}
                        </span>
                      )}
                    </div>
                    <div className="admin-banner-list-item__meta">
                      <span className={`badge ${configured ? "active" : "pending"}`}>
                        {configured ? "Configuré" : "À compléter"}
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openEditor(section)}
                      >
                        Modifier
                      </button>
                    </div>
                  </article>
                );
              })
            : null}
        </div>
      </div>

      <PlatformSettingsFloatModal
        open={modalOpen}
        section={modalSection}
        form={editorForm}
        saving={saving}
        onClose={() => {
          setModalOpen(false);
          setEditorForm(null);
        }}
        onSectionChange={setModalSection}
        onChange={setEditorForm}
        onSave={() => void saveEditor()}
      />
    </>
  );
}
