"use client";

import type { AdminIdentityRow } from "@/lib/admin/identity-panel-data";
import {
  documentTypeLabel,
  formatScorePercent,
  identityStatusBadgeClass,
  statusLabel,
} from "@/lib/admin/identity-panel-data";
import { formatDate } from "@/lib/format";

type IdentityHighlightsProps = {
  pending: AdminIdentityRow[];
  lowScore: AdminIdentityRow[];
  recentVerified: AdminIdentityRow[];
  recentRejected: AdminIdentityRow[];
  onOpenDossier: (id: string) => void;
};

export function IdentityHighlights({
  pending,
  lowScore,
  recentVerified,
  recentRejected,
  onOpenDossier,
}: IdentityHighlightsProps) {
  if (!pending.length && !lowScore.length && !recentVerified.length && !recentRejected.length) {
    return null;
  }

  return (
    <section className="admin-identity-highlights">
      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">En revue</span>
            <span className="card-sub">Validation manuelle requise</span>
          </div>
          <span className="badge pending">{pending.length}</span>
        </header>
        {pending.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucun dossier en attente</p>
        ) : (
          <ul className="admin-identity-mini-list">
            {pending.map((r) => (
              <li key={r.id} className="admin-identity-mini">
                <button type="button" className="admin-identity-mini__main" onClick={() => onOpenDossier(r.id)}>
                  <span className="bold">{r.userName}</span>
                  <span className="card-sub">{documentTypeLabel(r.documentType)}</span>
                </button>
                <span className={`badge ${identityStatusBadgeClass(r.status)}`}>{statusLabel(r.status)}</span>
                <span className="admin-identity-mini__meta">
                  {formatScorePercent(r.overallScore)} · {formatDate(r.submittedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Score faible</span>
            <span className="card-sub">Confiance OCR &lt; 65 %</span>
          </div>
          <span className="badge warning">{lowScore.length}</span>
        </header>
        {lowScore.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucun dossier à risque</p>
        ) : (
          <ul className="admin-identity-mini-list">
            {lowScore.map((r) => (
              <li key={r.id} className="admin-identity-mini">
                <button type="button" className="admin-identity-mini__main" onClick={() => onOpenDossier(r.id)}>
                  <span className="bold">{r.userName}</span>
                  <span className="card-sub">{r.userEmail}</span>
                </button>
                <span className="admin-identity-mini__score admin-identity-mini__score--low">
                  {formatScorePercent(r.overallScore)}
                </span>
                <span className="admin-identity-mini__meta">Liveness {formatScorePercent(r.livenessScore)}</span>
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Validés récemment</span>
            <span className="card-sub">Dernières approbations</span>
          </div>
        </header>
        {recentVerified.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucune validation récente</p>
        ) : (
          <ul className="admin-identity-mini-list">
            {recentVerified.map((r) => (
              <li key={r.id} className="admin-identity-mini">
                <button type="button" className="admin-identity-mini__main" onClick={() => onOpenDossier(r.id)}>
                  <span className="bold">{r.userName}</span>
                  <span className="card-sub">{documentTypeLabel(r.documentType)}</span>
                </button>
                <span className="badge active">Vérifié</span>
                <span className="admin-identity-mini__meta">
                  {r.verifiedAt ? formatDate(r.verifiedAt) : "—"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Refusés</span>
            <span className="card-sub">Motifs à consulter</span>
          </div>
          <span className="badge danger">{recentRejected.length}</span>
        </header>
        {recentRejected.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucun refus récent</p>
        ) : (
          <ul className="admin-identity-mini-list">
            {recentRejected.map((r) => (
              <li key={r.id} className="admin-identity-mini">
                <button type="button" className="admin-identity-mini__main" onClick={() => onOpenDossier(r.id)}>
                  <span className="bold">{r.userName}</span>
                  <span className="card-sub">{r.rejectionReason ?? "Motif non renseigné"}</span>
                </button>
                <span className="badge danger">Refusé</span>
                <span className="admin-identity-mini__meta">{formatDate(r.submittedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </article>
    </section>
  );
}
