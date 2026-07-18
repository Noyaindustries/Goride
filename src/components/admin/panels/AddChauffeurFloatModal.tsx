"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { readApiError, toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { downloadFileFromUrl } from "@/lib/client/download-file";

export type ChauffeurFormState = {
  name: string;
  email: string;
  password: string;
  phone: string;
  licenseNumber: string;
  licenseExpiry: string;
  yearsExperience: string;
  languages: string;
  serviceZones: string;
  bio: string;
  photoUrl: string | null;
  attachmentUrls: string[];
};

export const EMPTY_CHAUFFEUR_FORM: ChauffeurFormState = {
  name: "",
  email: "",
  password: "",
  phone: "",
  licenseNumber: "",
  licenseExpiry: "",
  yearsExperience: "0",
  languages: "Français",
  serviceZones: "Dakar",
  bio: "",
  photoUrl: null,
  attachmentUrls: [],
};

const MAX_ATTACHMENTS = 6;

function isPdfUrl(url: string): boolean {
  return url.includes(".pdf") || url.includes("application%2Fpdf");
}

type AddChauffeurFloatModalProps = {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
};

export function AddChauffeurFloatModal({ open, onClose, onCreated }: AddChauffeurFloatModalProps) {
  const [form, setForm] = useState<ChauffeurFormState>(EMPTY_CHAUFFEUR_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);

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
    if (!open) setForm(EMPTY_CHAUFFEUR_FORM);
  }, [open]);

  function set<K extends keyof ChauffeurFormState>(key: K, value: ChauffeurFormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function uploadPhoto(file: File) {
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("kind", "photo");
      fd.append("photo", file);
      const res = await fetch("/api/admin/hr/chauffeurs/upload", { method: "POST", body: fd });
      if (!res.ok) {
        toastOnError(await readApiError(res));
        return;
      }
      const data = (await res.json()) as { url: string };
      set("photoUrl", data.url);
      toastOnSuccess("Photo du chauffeur enregistrée.");
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = "";
    }
  }

  async function uploadAttachments(files: FileList) {
    const remaining = MAX_ATTACHMENTS - form.attachmentUrls.length;
    if (remaining <= 0) return;

    setUploadingFiles(true);
    try {
      const fd = new FormData();
      fd.append("kind", "attachments");
      for (const file of Array.from(files).slice(0, remaining)) {
        fd.append("files", file);
      }
      const res = await fetch("/api/admin/hr/chauffeurs/upload", { method: "POST", body: fd });
      if (!res.ok) {
        toastOnError(await readApiError(res));
        return;
      }
      const data = (await res.json()) as { urls: string[] };
      set(
        "attachmentUrls",
        [...form.attachmentUrls, ...data.urls].slice(0, MAX_ATTACHMENTS),
      );
      toastOnSuccess("Pièce(s) jointe(s) ajoutée(s).");
    } finally {
      setUploadingFiles(false);
      if (filesInputRef.current) filesInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/hr/chauffeurs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password || undefined,
          phone: form.phone.trim() || undefined,
          licenseNumber: form.licenseNumber.trim() || undefined,
          licenseExpiry: form.licenseExpiry.trim() || undefined,
          yearsExperience: Number(form.yearsExperience) || 0,
          languages: form.languages,
          serviceZones: form.serviceZones,
          bio: form.bio.trim() || undefined,
          photoUrl: form.photoUrl,
          attachmentUrls: form.attachmentUrls,
        }),
      });
      if (res.ok) {
        const body = (await res.json()) as { promoted?: boolean };
        toastOnSuccess(
          body.promoted
            ? "Compte client converti en chauffeur GoRide."
            : "Chauffeur GoRide créé. Communiquez-lui ses identifiants de connexion.",
        );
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

  const busy = saving || uploadingPhoto || uploadingFiles;

  return createPortal(
    <div className="admin-float-overlay" role="presentation" onClick={onClose}>
      <div
        className="admin-float-panel admin-float-panel--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-chauffeur-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="admin-float-panel__head">
          <div>
            <h2 id="add-chauffeur-title" className="admin-float-panel__title">
              Nouveau chauffeur GoRide
            </h2>
            <p className="admin-float-panel__sub">
              Compte, photo de profil et pièces jointes (permis, carte grise, etc.).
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
          <div className="admin-hr-chauffeur-media">
            <div className="admin-hr-chauffeur-photo">
              <span className="admin-float-photos__label">Photo du chauffeur</span>
              <div className="admin-hr-chauffeur-photo__preview">
                {form.photoUrl ? (
                  <img src={form.photoUrl} alt="" className="admin-hr-chauffeur-photo__img" />
                ) : (
                  <span className="admin-hr-chauffeur-photo__placeholder" aria-hidden>
                    <i className="fas fa-user-tie" />
                  </span>
                )}
              </div>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="admin-float-photos__input"
                aria-label="Photo du chauffeur"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void uploadPhoto(file);
                }}
              />
              <div className="admin-hr-chauffeur-photo__actions">
                <button
                  type="button"
                  className="btn btn-outline admin-btn--sm"
                  disabled={busy}
                  onClick={() => photoInputRef.current?.click()}
                >
                  {uploadingPhoto ? (
                    <>
                      <i className="fas fa-spinner fa-spin" aria-hidden /> Envoi…
                    </>
                  ) : (
                    <>
                      <i className="fas fa-camera" aria-hidden />{" "}
                      {form.photoUrl ? "Changer la photo" : "Ajouter une photo"}
                    </>
                  )}
                </button>
                {form.photoUrl ? (
                  <button
                    type="button"
                    className="btn btn-outline admin-btn--sm"
                    disabled={busy}
                    onClick={() => set("photoUrl", null)}
                  >
                    Retirer
                  </button>
                ) : null}
              </div>
              <p className="admin-float-photos__hint">JPEG, PNG ou WebP · 4 Mo max</p>
            </div>

            <div className="admin-float-photos admin-hr-chauffeur-attachments">
              <div className="admin-float-photos__head">
                <span className="admin-float-photos__label">Pièces jointes</span>
                <span className="admin-float-photos__hint">
                  {form.attachmentUrls.length}/{MAX_ATTACHMENTS} · images ou PDF (8 Mo)
                </span>
              </div>
              {form.attachmentUrls.length > 0 ? (
                <ul className="admin-hr-attachment-list">
                  {form.attachmentUrls.map((url, index) => (
                    <li key={`${url}-${index}`} className="admin-hr-attachment-list__item">
                      {isPdfUrl(url) ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="admin-hr-attachment-list__pdf"
                        >
                          <i className="fas fa-file-pdf" aria-hidden /> Document PDF
                        </a>
                      ) : (
                        <img src={url} alt="" className="admin-float-photos__thumb" />
                      )}
                      <button
                        type="button"
                        className="admin-float-photos__download"
                        aria-label="Télécharger la pièce jointe"
                        disabled={busy}
                        onClick={() => void downloadFileFromUrl(url, `chauffeur-piece-${index + 1}`)}
                      >
                        <i className="fas fa-download" aria-hidden />
                      </button>
                      <button
                        type="button"
                        className="admin-float-photos__remove"
                        aria-label="Supprimer la pièce jointe"
                        disabled={busy}
                        onClick={() =>
                          set(
                            "attachmentUrls",
                            form.attachmentUrls.filter((_, i) => i !== index),
                          )
                        }
                      >
                        <i className="fas fa-times" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="admin-float-photos__empty">
                  Permis, pièce d&apos;identité, assurance…
                </p>
              )}
              <div className="admin-float-photos__actions">
                <input
                  ref={filesInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  multiple
                  className="admin-float-photos__input"
                  aria-label="Pièces jointes du chauffeur"
                  disabled={busy || form.attachmentUrls.length >= MAX_ATTACHMENTS}
                  onChange={(e) => {
                    if (e.target.files?.length) void uploadAttachments(e.target.files);
                  }}
                />
                <button
                  type="button"
                  className="btn btn-outline admin-float-photos__add"
                  disabled={busy || form.attachmentUrls.length >= MAX_ATTACHMENTS}
                  onClick={() => filesInputRef.current?.click()}
                >
                  {uploadingFiles ? (
                    <>
                      <i className="fas fa-spinner fa-spin" aria-hidden /> Envoi…
                    </>
                  ) : (
                    <>
                      <i className="fas fa-paperclip" aria-hidden /> Ajouter des fichiers
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="admin-float-form__grid">
            <label className="admin-field">
              <span>Nom complet</span>
              <input
                className="admin-select"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                required
                autoComplete="name"
              />
            </label>
            <label className="admin-field">
              <span>Email</span>
              <input
                className="admin-select"
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                required
                autoComplete="off"
              />
            </label>
            <label className="admin-field">
              <span>Mot de passe initial</span>
              <input
                className="admin-select"
                type="password"
                minLength={8}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                placeholder="8 caractères min. (nouveau compte)"
                autoComplete="new-password"
              />
            </label>
            <label className="admin-field">
              <span>Téléphone</span>
              <input
                className="admin-select"
                type="tel"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="+225…"
              />
            </label>
            <label className="admin-field">
              <span>N° permis</span>
              <input
                className="admin-select"
                value={form.licenseNumber}
                onChange={(e) => set("licenseNumber", e.target.value)}
              />
            </label>
            <label className="admin-field">
              <span>Expiration permis</span>
              <input
                className="admin-select"
                type="date"
                value={form.licenseExpiry}
                onChange={(e) => set("licenseExpiry", e.target.value)}
              />
            </label>
            <label className="admin-field">
              <span>Années d&apos;expérience</span>
              <input
                className="admin-select"
                type="number"
                min={0}
                max={50}
                value={form.yearsExperience}
                onChange={(e) => set("yearsExperience", e.target.value)}
              />
            </label>
            <label className="admin-field">
              <span>Langues</span>
              <input
                className="admin-select"
                value={form.languages}
                onChange={(e) => set("languages", e.target.value)}
                placeholder="Français, Wolof…"
              />
            </label>
            <label className="admin-field">
              <span>Zones de service</span>
              <input
                className="admin-select"
                value={form.serviceZones}
                onChange={(e) => set("serviceZones", e.target.value)}
                placeholder="Dakar, Abidjan…"
              />
            </label>
          </div>

          <label className="admin-field admin-field--full">
            <span>Présentation (optionnel)</span>
            <textarea
              className="admin-select"
              rows={2}
              value={form.bio}
              onChange={(e) => set("bio", e.target.value)}
            />
          </label>

          <p className="admin-muted admin-hr-form__hint">
            Si l&apos;email correspond déjà à un client, le compte sera promu chauffeur (mot de
            passe facultatif).
          </p>

          <div className="admin-float-form__actions">
            <button type="button" className="btn btn-outline" disabled={busy} onClick={onClose}>
              Annuler
            </button>
            <button
              type="submit"
              className="btn btn-gold"
              disabled={busy || !form.name.trim() || !form.email.trim()}
            >
              {saving ? "Création…" : "Créer le chauffeur"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
