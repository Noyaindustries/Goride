"use client";

import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import type { AdminIdentityRow } from "@/lib/admin/identity-panel-data";
import {
  CREDIT_BAND_LABELS,
  documentTypeLabel,
  formatScorePercent,
  identityStatusBadgeClass,
  statusLabel,
} from "@/lib/admin/identity-panel-data";
import { formatDate } from "@/lib/format";
import { downloadFileFromUrl } from "@/lib/client/download-file";

type IdentityDetail = AdminIdentityRow & {
  userPhone: string | null;
  userIdentityStatus: string;
  addressPostalCode: string | null;
  hasDocumentFront: boolean;
  hasDocumentBack: boolean;
  hasSelfie: boolean;
  files?: {
    front: string | null;
    back: string | null;
    selfie: string | null;
  };
  checks: { checkType: string; passed: boolean; score: number | null }[];
};

const CHECK_LABELS: Record<string, string> = {
  ocr: "OCR document",
  liveness: "Liveness",
  face_match: "Correspondance visage",
  document_validity: "Validité document",
  license_validity: "Validité permis",
  address: "Adresse",
  credit: "Score crédit",
};

type IdentityReviewFloatModalProps = {
  open: boolean;
  dossierId: string | null;
  row: AdminIdentityRow | null;
  saving: boolean;
  onClose: () => void;
  onApprove: () => void;
  onReject: (reason: string) => void;
};

export function IdentityReviewFloatModal({
  open,
  dossierId,
  row,
  saving,
  onClose,
  onApprove,
  onReject,
}: IdentityReviewFloatModalProps) {
  const [detail, setDetail] = useState<IdentityDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [rejectReason, setRejectReason] = useState("Document illisible ou non conforme");

  useEffect(() => {
    if (!open) {
      setDetail(null);
      setRejectReason("Document illisible ou non conforme");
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

  useEffect(() => {
    if (!open || !dossierId) return;
    let cancelled = false;
    setLoading(true);
    void fetch(`/api/admin/identity/${dossierId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setDetail(data as IdentityDetail);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, dossierId]);

  if (!open || typeof document === "undefined") return null;

  const d = detail ?? row;
  const canReview = d?.status === "en_cours";

  return createPortal(
    <div className="admin-float-overlay" role="presentation" onClick={() => !saving && onClose()}>
      <div
        className="admin-float-panel admin-float-panel--identity"
        role="dialog"
        aria-modal="true"
        aria-labelledby="identity-review-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="admin-float-panel__head">
          <div>
            <h2 id="identity-review-title" className="admin-float-panel__title">
              Dossier KYC
            </h2>
            <p className="admin-float-panel__sub">
              {d ? `${d.userName} · ${d.userEmail}` : "Chargement…"}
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

        <div className="admin-float-form admin-identity-review-form">
          {loading && !d ? (
            <p className="card-sub">Chargement du dossier…</p>
          ) : !d ? (
            <p className="card-sub">Dossier introuvable.</p>
          ) : (
            <>
              <div className="admin-identity-review-head">
                <span className={`badge ${identityStatusBadgeClass(d.status)}`}>
                  {statusLabel(d.status)}
                </span>
                <span className="admin-identity-review-doc">{documentTypeLabel(d.documentType)}</span>
                {d.reviewedByAdmin ? (
                  <span className="chip">Revue admin</span>
                ) : null}
              </div>

              <div className="admin-identity-review-scores">
                {(
                  [
                    { label: "Score global", value: formatScorePercent(d.overallScore) },
                    { label: "Liveness", value: formatScorePercent(d.livenessScore) },
                    { label: "Face match", value: formatScorePercent(d.faceMatchScore) },
                    { label: "OCR", value: formatScorePercent(d.ocrConfidence) },
                  ] as const
                ).map((s) => (
                  <div key={s.label} className="mini-stat admin-identity-score-stat">
                    <div className="n">{s.value}</div>
                    <div className="l">{s.label}</div>
                  </div>
                ))}
              </div>

              <div className="admin-identity-review-grid">
                <div>
                  <span className="admin-identity-review-label">Crédit</span>
                  <p>
                    {d.creditScore != null ? d.creditScore : "—"}
                    {d.creditScoreBand
                      ? ` · ${CREDIT_BAND_LABELS[d.creditScoreBand] ?? d.creditScoreBand}`
                      : ""}
                  </p>
                </div>
                <div>
                  <span className="admin-identity-review-label">Adresse</span>
                  <p>
                    {[d.addressLine, d.addressCity, d.addressCountry].filter(Boolean).join(", ") ||
                      "—"}
                    {d.addressVerified != null ? (
                      <span className={`badge ${d.addressVerified ? "active" : "danger"}`}>
                        {d.addressVerified ? "Vérifiée" : "Non vérifiée"}
                      </span>
                    ) : null}
                  </p>
                </div>
                <div>
                  <span className="admin-identity-review-label">Validations auto</span>
                  <p>
                    Document {d.documentValid ? "✓" : "✗"} · Permis{" "}
                    {d.licenseValid == null ? "—" : d.licenseValid ? "✓" : "✗"}
                  </p>
                </div>
                {detail?.files &&
                (detail.files.front || detail.files.back || detail.files.selfie) ? (
                  <div className="admin-identity-review-files" style={{ gridColumn: "1 / -1" }}>
                    <span className="admin-identity-review-label">Documents (stockage local)</span>
                    <ul className="admin-identity-review-files__grid">
                      {(
                        [
                          { key: "front", label: "Recto", url: detail.files.front },
                          { key: "back", label: "Verso", url: detail.files.back },
                          { key: "selfie", label: "Selfie", url: detail.files.selfie },
                        ] as const
                      )
                        .filter((item) => item.url)
                        .map((item) => (
                          <li key={item.key} className="admin-identity-review-files__item">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={item.url!} alt="" className="admin-identity-review-files__img" />
                            <div className="admin-identity-review-files__actions">
                              <span>{item.label}</span>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() =>
                                  void downloadFileFromUrl(
                                    item.url!,
                                    `kyc-${item.key}-${dossierId ?? "dossier"}.jpg`,
                                  ).catch(() => undefined)
                                }
                              >
                                <i className="fas fa-download" aria-hidden /> Télécharger
                              </button>
                            </div>
                          </li>
                        ))}
                    </ul>
                  </div>
                ) : (
                  <div>
                    <span className="admin-identity-review-label">Pièces jointes</span>
                    <p>
                      {[
                        detail?.hasDocumentFront && "Recto",
                        detail?.hasDocumentBack && "Verso",
                        detail?.hasSelfie && "Selfie",
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Aucune"}
                    </p>
                  </div>
                )}
                <div>
                  <span className="admin-identity-review-label">Soumis le</span>
                  <p>{formatDate(d.submittedAt)}</p>
                </div>
                {d.verifiedAt ? (
                  <div>
                    <span className="admin-identity-review-label">Vérifié le</span>
                    <p>{formatDate(d.verifiedAt)}</p>
                  </div>
                ) : null}
              </div>

              {detail?.checks?.length ? (
                <div className="admin-identity-checks">
                  <span className="admin-identity-review-label">Contrôles pipeline</span>
                  <ul>
                    {detail.checks.map((c) => (
                      <li key={c.checkType}>
                        <span>{CHECK_LABELS[c.checkType] ?? c.checkType}</span>
                        <span className={c.passed ? "text-emerald-700" : "text-red-600"}>
                          {c.passed ? "OK" : "Échec"}
                          {c.score != null ? ` (${Math.round(c.score * 100)}%)` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {d.rejectionReason ? (
                <div className="alert danger admin-identity-reject-alert">
                  <div className="alert-title">Motif de refus</div>
                  <div className="alert-desc">{d.rejectionReason}</div>
                </div>
              ) : null}

              {canReview ? (
                <label className="admin-field admin-field--full">
                  <span>Motif de refus (si rejet)</span>
                  <textarea
                    className="admin-select"
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Expliquez la décision au client…"
                  />
                </label>
              ) : null}
            </>
          )}

          <div className="admin-float-form__actions">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
              Fermer
            </button>
            {canReview ? (
              <>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={saving}
                  onClick={() => onReject(rejectReason.trim() || "Non conforme")}
                >
                  Refuser
                </button>
                <button type="button" className="btn btn-gold" disabled={saving} onClick={onApprove}>
                  {saving ? "Traitement…" : "Valider l'identité"}
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
