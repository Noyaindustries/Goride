"use client";

import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { ROLE_LABELS } from "@/lib/admin/clients-panel-data";
import { readApiError, toastOnError, toastOnSuccess } from "@/lib/action-feedback";

export type AddUserFormState = {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: "user" | "chauffeur" | "admin";
  profileType: "personnel" | "professionnel";
};

const EMPTY_FORM: AddUserFormState = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "user",
  profileType: "personnel",
};

type AddUserFloatModalProps = {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
};

export function AddUserFloatModal({ open, onClose, onCreated }: AddUserFloatModalProps) {
  const [form, setForm] = useState<AddUserFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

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

  useEffect(() => {
    if (!open) setForm(EMPTY_FORM);
  }, [open]);

  function set<K extends keyof AddUserFormState>(key: K, value: AddUserFormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: form.phone.trim() || undefined,
          role: form.role,
          profileType: form.profileType,
        }),
      });
      if (res.ok) {
        toastOnSuccess("Compte créé. Communiquez les identifiants à l'utilisateur.");
        onClose();
        onCreated();
      } else {
        toastOnError(await readApiError(res));
      }
    } finally {
      setSaving(false);
    }
  }

  if (!open || typeof document === "undefined") return null;

  const canSubmit =
    form.name.trim().length > 0 &&
    form.email.trim().length > 0 &&
    form.password.length >= 8;

  return createPortal(
    <div className="admin-float-overlay" role="presentation" onClick={onClose}>
      <div
        className="admin-float-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-user-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="admin-float-panel__head">
          <div>
            <h2 id="add-user-title" className="admin-float-panel__title">
              Nouveau compte
            </h2>
            <p className="admin-float-panel__sub">
              Créez un utilisateur et attribuez-lui un rôle (client, chauffeur ou administrateur).
            </p>
          </div>
          <button
            type="button"
            className="admin-float-panel__close"
            aria-label="Fermer"
            onClick={onClose}
          >
            <i className="fas fa-times" aria-hidden />
          </button>
        </header>

        <form className="admin-float-form" onSubmit={(e) => void handleSubmit(e)}>
          <div className="admin-float-form__grid">
            <label className="admin-field">
              <span>Nom complet *</span>
              <input
                className="admin-select"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                autoComplete="name"
                required
              />
            </label>
            <label className="admin-field">
              <span>Email *</span>
              <input
                className="admin-select"
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                autoComplete="email"
                required
              />
            </label>
            <label className="admin-field">
              <span>Téléphone</span>
              <input
                className="admin-select"
                type="tel"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="07 00 00 00 00"
              />
            </label>
            <label className="admin-field">
              <span>Mot de passe *</span>
              <input
                className="admin-select"
                type="password"
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                minLength={8}
                autoComplete="new-password"
                required
              />
            </label>
            <label className="admin-field">
              <span>Rôle *</span>
              <select
                className="admin-select"
                value={form.role}
                onChange={(e) =>
                  set("role", e.target.value as AddUserFormState["role"])
                }
              >
                <option value="user">{ROLE_LABELS.user}</option>
                <option value="chauffeur">{ROLE_LABELS.chauffeur}</option>
                <option value="admin">{ROLE_LABELS.admin}</option>
              </select>
            </label>
            <label className="admin-field">
              <span>Type de profil</span>
              <select
                className="admin-select"
                value={form.profileType}
                onChange={(e) =>
                  set("profileType", e.target.value as AddUserFormState["profileType"])
                }
              >
                <option value="personnel">Personnel</option>
                <option value="professionnel">Professionnel</option>
              </select>
            </label>
          </div>

          <p className="admin-muted admin-hr-form__hint">
            L&apos;email est marqué comme vérifié. Pour un chauffeur avec permis et documents,
            utilisez aussi <strong>RH · Chauffeurs → Ajouter un chauffeur</strong>.
          </p>

          <div className="admin-float-form__actions">
            <button type="button" className="btn btn-outline" disabled={saving} onClick={onClose}>
              Annuler
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving || !canSubmit}>
              {saving ? "Création…" : "Créer le compte"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
