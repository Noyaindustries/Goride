"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_FOOTER_EDITABLE,
  type PlatformEditableConfig,
} from "@/lib/admin/platform-settings-editor";
import type { FooterEditableConfig } from "@/lib/admin/footer-settings";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { formatDate } from "@/lib/format";

type FooterSettingsEditorProps = {
  active: boolean;
};

type SettingsResponse = {
  editable?: PlatformEditableConfig;
};

function setFooterField<K extends keyof FooterEditableConfig>(
  form: FooterEditableConfig,
  key: K,
  value: FooterEditableConfig[K],
): FooterEditableConfig {
  return { ...form, [key]: value };
}

export function FooterSettingsEditor({ active }: FooterSettingsEditorProps) {
  const [form, setForm] = useState<FooterEditableConfig>(DEFAULT_FOOTER_EDITABLE);
  const [meta, setMeta] = useState<{ updatedAt: string | null; updatedByEmail: string | null }>({
    updatedAt: null,
    updatedByEmail: null,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings");
      if (!res.ok) throw new Error("Chargement impossible");
      const json = (await res.json()) as SettingsResponse;
      if (json.editable?.footer) {
        setForm(json.editable.footer);
        setMeta({
          updatedAt: json.editable.updatedAt,
          updatedByEmail: json.editable.updatedByEmail,
        });
      }
    } catch (err) {
      toastOnError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (active) void load();
  }, [active, load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ footer: form }),
      });
      const json = (await res.json()) as { error?: string; editable?: PlatformEditableConfig };
      if (!res.ok) throw new Error(json.error ?? "Enregistrement impossible");
      if (json.editable?.footer) {
        setForm(json.editable.footer);
        setMeta({
          updatedAt: json.editable.updatedAt,
          updatedByEmail: json.editable.updatedByEmail,
        });
      }
      toastOnSuccess("Pied de page enregistré.");
      window.dispatchEvent(new Event("goride-branding-updated"));
    } catch (err) {
      toastOnError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div id="settings-footer" className="card card-elevated admin-settings-section" style={{ marginBottom: "1.25rem" }}>
      <div className="card-header">
        <div>
          <span className="card-title">Pied de page</span>
          <span className="card-sub">
            {meta.updatedAt
              ? `Dernière MAJ ${formatDate(meta.updatedAt)}${meta.updatedByEmail ? ` · ${meta.updatedByEmail}` : ""}`
              : "Coordonnées affichées sur le pied de page, le support et les mentions légales"}
          </span>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => void load()} disabled={loading}>
          Actualiser
        </button>
      </div>

      <form className="admin-float-form" onSubmit={(e) => void save(e)}>
        <div className="admin-float-form__grid">
          <label className="admin-field" style={{ gridColumn: "1 / -1" }}>
            <span>Description (sous le logo)</span>
            <textarea
              className="admin-select"
              rows={3}
              value={form.tagline}
              onChange={(e) => setForm(setFooterField(form, "tagline", e.target.value))}
              required
            />
          </label>
          <label className="admin-field" style={{ gridColumn: "1 / -1" }}>
            <span>Localisation / adresse</span>
            <input
              className="admin-select"
              value={form.address}
              onChange={(e) => setForm(setFooterField(form, "address", e.target.value))}
              required
            />
          </label>
          <label className="admin-field">
            <span>Numéro de téléphone</span>
            <input
              className="admin-select"
              value={form.phone}
              onChange={(e) => setForm(setFooterField(form, "phone", e.target.value))}
              required
            />
          </label>
          <label className="admin-field">
            <span>E-mail</span>
            <input
              className="admin-select"
              type="email"
              value={form.email}
              onChange={(e) => setForm(setFooterField(form, "email", e.target.value))}
              required
            />
          </label>
          <label className="admin-field" style={{ gridColumn: "1 / -1" }}>
            <span>Mention légale (après « © année Nom »)</span>
            <input
              className="admin-select"
              value={form.copyrightSuffix}
              onChange={(e) => setForm(setFooterField(form, "copyrightSuffix", e.target.value))}
              required
            />
          </label>
          <label className="admin-field">
            <span>Instagram (URL)</span>
            <input
              className="admin-select"
              type="url"
              placeholder="https://instagram.com/…"
              value={form.socialInstagram ?? ""}
              onChange={(e) =>
                setForm(setFooterField(form, "socialInstagram", e.target.value.trim() || null))
              }
            />
          </label>
          <label className="admin-field">
            <span>Facebook (URL)</span>
            <input
              className="admin-select"
              type="url"
              placeholder="https://facebook.com/…"
              value={form.socialFacebook ?? ""}
              onChange={(e) =>
                setForm(setFooterField(form, "socialFacebook", e.target.value.trim() || null))
              }
            />
          </label>
          <label className="admin-field">
            <span>LinkedIn (URL)</span>
            <input
              className="admin-select"
              type="url"
              placeholder="https://linkedin.com/…"
              value={form.socialLinkedin ?? ""}
              onChange={(e) =>
                setForm(setFooterField(form, "socialLinkedin", e.target.value.trim() || null))
              }
            />
          </label>
          <label className="admin-field">
            <span>YouTube (URL)</span>
            <input
              className="admin-select"
              type="url"
              placeholder="https://youtube.com/…"
              value={form.socialYoutube ?? ""}
              onChange={(e) =>
                setForm(setFooterField(form, "socialYoutube", e.target.value.trim() || null))
              }
            />
          </label>
        </div>

        <p className="admin-float-form__hint">
          Les réseaux sociaux sans URL sont masqués sur le site. La ligne de copyright affiche :{" "}
          <strong>© {new Date().getFullYear()} [Nom app]. {form.copyrightSuffix || "…"}</strong>
        </p>

        <div className="admin-float-form__actions">
          <button type="submit" className="btn btn-gold" disabled={saving || loading}>
            {saving ? "Enregistrement…" : "Enregistrer le pied de page"}
          </button>
        </div>
      </form>
    </div>
  );
}
