"use client";

import { useEffect, useRef, useState } from "react";
import { readApiError, toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { downloadFileFromUrl } from "@/lib/client/download-file";

type BrandingAssetKind = "favicon" | "logo";

type BrandingAssetFieldProps = {
  kind: BrandingAssetKind;
  label: string;
  hint: string;
  accept: string;
  value: string | null;
  disabled?: boolean;
  onChange: (url: string | null) => void;
};

export function BrandingAssetField({
  kind,
  label,
  hint,
  accept,
  value,
  disabled,
  onChange,
}: BrandingAssetFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [storageHint, setStorageHint] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/admin/branding/upload", { credentials: "same-origin" })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { ready?: boolean; hint?: string | null };
        if (!cancelled && data.ready === false && data.hint) {
          setStorageHint(data.hint);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function onFileSelected(files: FileList | null) {
    if (!files?.length || disabled) return;
    const file = files[0];
    const formData = new FormData();
    formData.set("kind", kind);
    formData.set("file", file);

    setUploading(true);
    setUploadError(null);
    const res = await fetch("/api/admin/branding/upload", {
      method: "POST",
      body: formData,
      credentials: "same-origin",
    });
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";

    if (!res.ok) {
      const message = await readApiError(res, "Échec du téléversement.");
      setUploadError(message);
      toastOnError(message);
      return;
    }

    const data = (await res.json()) as { url: string };
    onChange(data.url);
    toastOnSuccess("Fichier téléversé — cliquez « Enregistrer en base » pour l’afficher sur le site.");
  }

  return (
    <div className="admin-branding-asset" style={{ gridColumn: "1 / -1" }}>
      <p className="admin-branding-asset__label">{label}</p>
      <p className="admin-branding-asset__hint">
        {hint} · JPEG, PNG ou WebP (logo) · stockage cloud ou local selon l’environnement
      </p>
      {storageHint ? <p className="admin-branding-asset__error">{storageHint}</p> : null}

      <div className="admin-branding-asset__row">
        {value ? (
          <div
            className={`admin-branding-asset__preview ${kind === "favicon" ? "admin-branding-asset__preview--favicon" : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="" />
          </div>
        ) : (
          <div className="admin-branding-asset__preview admin-branding-asset__preview--empty">
            <i className={`fas ${kind === "favicon" ? "fa-window-maximize" : "fa-image"}`} aria-hidden />
          </div>
        )}

        <div className="admin-branding-asset__actions">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="sr-only"
            disabled={disabled || uploading}
            onChange={(e) => void onFileSelected(e.target.files)}
          />
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={disabled || uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? "Envoi…" : value ? "Remplacer" : "Depuis l’ordinateur"}
          </button>
          {value ? (
            <>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={disabled || uploading || downloading}
                onClick={() => {
                  setDownloading(true);
                  void downloadFileFromUrl(
                    value,
                    kind === "favicon" ? "favicon" : "logo",
                  )
                    .catch(() => setUploadError("Téléchargement impossible."))
                    .finally(() => setDownloading(false));
                }}
              >
                <i className="fas fa-download" aria-hidden />{" "}
                {downloading ? "…" : "Télécharger"}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={disabled || uploading}
                onClick={() => onChange(null)}
              >
                Par défaut
              </button>
            </>
          ) : null}
        </div>
      </div>

      <label className="admin-field" style={{ marginTop: "0.5rem" }}>
        <span>Ou URL directe</span>
        <input
          className="admin-select"
          value={value ?? ""}
          placeholder={kind === "favicon" ? "/goride-icon.svg" : "https://…"}
          disabled={disabled || uploading}
          onChange={(e) => onChange(e.target.value.trim() || null)}
        />
      </label>

      {uploadError ? <p className="admin-branding-asset__error">{uploadError}</p> : null}
    </div>
  );
}
