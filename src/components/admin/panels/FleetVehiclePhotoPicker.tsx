"use client";

import { useEffect, useRef, useState } from "react";
import { notifyApiResponse } from "@/lib/action-feedback";
import { downloadFileFromUrl } from "@/lib/client/download-file";
import { isVehiclePhotoApiUrl } from "@/lib/fleet/vehicle-photo-url";
import { vehicleImageDisplayUrl } from "@/lib/uploads/blob-url";

const MAX_PHOTOS = 8;

type FleetVehiclePhotoPickerProps = {
  imageUrls: string[];
  disabled?: boolean;
  onChange: (urls: string[]) => void;
};

export function FleetVehiclePhotoPicker({
  imageUrls,
  disabled,
  onChange,
}: FleetVehiclePhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});
  const [storageHint, setStorageHint] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/admin/vehicles/photos", { credentials: "same-origin" })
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

  async function onFilesSelected(files: FileList | null) {
    if (!files?.length || disabled) return;

    const remaining = MAX_PHOTOS - imageUrls.length;
    if (remaining <= 0) {
      setUploadError(`Maximum ${MAX_PHOTOS} photos.`);
      return;
    }

    const batch = Array.from(files).slice(0, remaining);
    const formData = new FormData();
    for (const file of batch) {
      formData.append("photos", file);
    }

    setUploading(true);
    setUploadError(null);
    const res = await fetch("/api/admin/vehicles/photos", {
      method: "POST",
      body: formData,
      credentials: "same-origin",
    });
    setUploading(false);

    if (inputRef.current) inputRef.current.value = "";

    if (!(await notifyApiResponse(res, { successMessage: "Photo(s) ajoutée(s)." }))) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setUploadError(body?.error ?? "Échec du téléversement.");
      return;
    }

    const data = (await res.json()) as { urls: string[] };
    onChange([...imageUrls, ...data.urls].slice(0, MAX_PHOTOS));
  }

  function removeAt(index: number) {
    onChange(imageUrls.filter((_, i) => i !== index));
  }

  function setCover(index: number) {
    if (index === 0) return;
    const next = [...imageUrls];
    const [cover] = next.splice(index, 1);
    onChange([cover, ...next]);
  }

  return (
    <div className="admin-float-photos">
      <div className="admin-float-photos__head">
        <span className="admin-float-photos__label">Photos du véhicule</span>
        <span className="admin-float-photos__hint">
          {imageUrls.length}/{MAX_PHOTOS} · JPEG, PNG ou WebP (6 Mo max)
        </span>
      </div>

      {imageUrls.length > 0 ? (
        <ul className="admin-float-photos__grid">
          {imageUrls.map((url, index) => (
            <li key={`${url}-${index}`} className="admin-float-photos__item">
              <img
                src={vehicleImageDisplayUrl(url)}
                alt=""
                className="admin-float-photos__thumb"
                onError={() => setBrokenUrls((prev) => ({ ...prev, [url]: true }))}
              />
              {brokenUrls[url] ? (
                <p className="admin-float-photos__error" style={{ margin: "0.25rem 0 0", fontSize: "0.75rem" }}>
                  {isVehiclePhotoApiUrl(url)
                    ? "Photo locale introuvable en production — ré-uploadez le fichier."
                    : "Image introuvable — vérifiez l’URL ou ré-uploadez."}
                </p>
              ) : null}
              {index === 0 ? (
                <span className="admin-float-photos__cover">Couverture</span>
              ) : (
                <button
                  type="button"
                  className="admin-float-photos__cover-btn"
                  disabled={disabled || uploading}
                  onClick={() => setCover(index)}
                >
                  Définir couverture
                </button>
              )}
              <button
                type="button"
                className="admin-float-photos__download"
                aria-label="Télécharger la photo"
                disabled={disabled || uploading}
                onClick={() => void downloadFileFromUrl(url, `vehicule-photo-${index + 1}`)}
              >
                <i className="fas fa-download" aria-hidden />
              </button>
              <button
                type="button"
                className="admin-float-photos__remove"
                aria-label="Supprimer la photo"
                disabled={disabled || uploading}
                onClick={() => removeAt(index)}
              >
                <i className="fas fa-times" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="admin-float-photos__empty">
          Aucune photo personnalisée — des images par défaut seront utilisées selon la catégorie.
        </p>
      )}

      {storageHint ? (
        <p className="admin-float-photos__error" role="alert">
          {storageHint}
        </p>
      ) : null}

      {uploadError ? <p className="admin-float-photos__error">{uploadError}</p> : null}

      <div className="admin-float-photos__actions">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="admin-float-photos__input"
          disabled={disabled || uploading || imageUrls.length >= MAX_PHOTOS}
          onChange={(e) => void onFilesSelected(e.target.files)}
        />
        <button
          type="button"
          className="btn btn-outline admin-float-photos__add"
          disabled={disabled || uploading || imageUrls.length >= MAX_PHOTOS}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <>
              <i className="fas fa-spinner fa-spin" aria-hidden /> Envoi…
            </>
          ) : (
            <>
              <i className="fas fa-camera" aria-hidden /> Ajouter des photos
            </>
          )}
        </button>
      </div>
    </div>
  );
}
