"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { IdentityVerificationWizard } from "@/components/identity/IdentityVerificationWizard";
import {
  CHECK_LABELS,
  CREDIT_BAND_LABELS,
  DOCUMENT_LABELS,
  STATUS_LABELS,
  fetchIdentityStatus,
  parseCheckResults,
  type IdentityStatusPayload,
} from "@/lib/identity/client";

const REQUIREMENTS = [
  {
    icon: "fa-id-card",
    title: "Pièce officielle",
    desc: "Permis, carte d'identité ou passeport — photo nette, sans reflet.",
  },
  {
    icon: "fa-camera",
    title: "Selfie en direct",
    desc: "Visage dégagé, bonne lumière. Pas de photo d'écran ou imprimée.",
  },
  {
    icon: "fa-location-dot",
    title: "Adresse complète",
    desc: "Rue, ville et pays pour la vérification et le score de crédit.",
  },
];

function statusTone(status: string): string {
  if (status === "verifie") return "success";
  if (status === "en_cours") return "info";
  if (status === "rejete") return "danger";
  return "warning";
}

function formatPercent(score: number | null | undefined): string {
  if (score == null) return "—";
  return `${Math.round(score * 100)} %`;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`account-pill account-pill--${statusTone(status)}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

function VerifiedSummary({ status }: { status: IdentityStatusPayload }) {
  const checks = parseCheckResults(status.latest?.checkResults);

  return (
    <section className="account-identity__panel account-identity__panel--success">
      <div className="account-identity__panel-head">
        <span className="account-identity__panel-icon" aria-hidden>
          <i className="fas fa-circle-check" />
        </span>
        <div>
          <h2 className="account-identity__panel-title">Identité vérifiée</h2>
          <p className="account-identity__panel-desc">
            Votre compte est validé pour louer en autonomie sur GoRide.
          </p>
        </div>
        <StatusBadge status="verifie" />
      </div>
      <dl className="account-identity__metrics">
        <div>
          <dt>Permis</dt>
          <dd>{status.licenseVerified ? "Confirmé" : "Non requis"}</dd>
        </div>
        <div>
          <dt>Adresse</dt>
          <dd>{status.addressVerified ? "Vérifiée" : "En attente"}</dd>
        </div>
        <div>
          <dt>Score crédit</dt>
          <dd>
            {status.creditScore != null ? (
              <>
                {status.creditScore}
                {status.creditScoreBand
                  ? ` (${CREDIT_BAND_LABELS[status.creditScoreBand] ?? status.creditScoreBand})`
                  : null}
              </>
            ) : (
              "—"
            )}
          </dd>
        </div>
        {status.latest ? (
          <div>
            <dt>Dernière analyse</dt>
            <dd>{formatDate(status.latest.verifiedAt ?? status.latest.submittedAt)}</dd>
          </div>
        ) : null}
      </dl>
      {checks.length > 0 ? (
        <ul className="account-identity__checks">
          {checks.map((c) => (
            <li key={c.checkType} className={c.passed ? "is-pass" : "is-fail"}>
              <span>{CHECK_LABELS[c.checkType] ?? c.checkType.replace(/_/g, " ")}</span>
              <span>{c.passed ? "Validé" : "Échec"}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function PendingSummary({ status }: { status: IdentityStatusPayload }) {
  const latest = status.latest;
  return (
    <section className="account-identity__panel account-identity__panel--info">
      <div className="account-identity__panel-head">
        <span className="account-identity__panel-icon" aria-hidden>
          <i className="fas fa-hourglass-half" />
        </span>
        <div>
          <h2 className="account-identity__panel-title">Analyse en cours</h2>
          <p className="account-identity__panel-desc">
            Votre dossier est en cours de traitement. Vous serez notifié dès la décision.
          </p>
        </div>
        <StatusBadge status="en_cours" />
      </div>
      {latest ? (
        <dl className="account-identity__metrics">
          <div>
            <dt>Document</dt>
            <dd>{DOCUMENT_LABELS[latest.documentType] ?? latest.documentType}</dd>
          </div>
          <div>
            <dt>Soumis le</dt>
            <dd>{formatDate(latest.submittedAt)}</dd>
          </div>
          <div>
            <dt>Score provisoire</dt>
            <dd>{formatPercent(latest.overallScore)}</dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
}

function RejectedSummary({
  status,
  onRetry,
}: {
  status: IdentityStatusPayload;
  onRetry: () => void;
}) {
  return (
    <section className="account-identity__panel account-identity__panel--danger">
      <div className="account-identity__panel-head">
        <span className="account-identity__panel-icon" aria-hidden>
          <i className="fas fa-triangle-exclamation" />
        </span>
        <div>
          <h2 className="account-identity__panel-title">Vérification refusée</h2>
          <p className="account-identity__panel-desc">
            {status.latest?.rejectionReason ??
              "Le dossier n'a pas passé tous les contrôles. Soumettez de nouvelles photos lisibles."}
          </p>
        </div>
        <StatusBadge status="rejete" />
      </div>
      <button type="button" className="account-overview__cta account-overview__cta--inline" onClick={onRetry}>
        <i className="fas fa-rotate-right" aria-hidden /> Soumettre à nouveau
      </button>
    </section>
  );
}

export function AccountIdentity() {
  const [status, setStatus] = useState<IdentityStatusPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [showWizard, setShowWizard] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    const data = await fetchIdentityStatus();
    setStatus(data);
    if (data?.identityStatus === "non_verifie") setShowWizard(true);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    const s = status?.identityStatus;
    if (s === "en_cours" || s === "verifie") setShowWizard(false);
  }, [status?.identityStatus]);

  const identityStatus = status?.identityStatus ?? "non_verifie";
  const isVerified = identityStatus === "verifie";
  const isPending = identityStatus === "en_cours";
  const isRejected = identityStatus === "rejete";
  const canSubmit = identityStatus === "non_verifie" || isRejected;

  const statCards = status
    ? [
        {
          id: "identity",
          label: "Statut KYC",
          value: STATUS_LABELS[identityStatus] ?? identityStatus,
          icon: "fa-shield-halved",
          tone: statusTone(identityStatus),
        },
        {
          id: "license",
          label: "Permis",
          value: status.licenseVerified ? "Validé" : "À confirmer",
          icon: "fa-id-card-clip",
          tone: status.licenseVerified ? "success" : "warning",
        },
        {
          id: "address",
          label: "Adresse",
          value: status.addressVerified ? "Vérifiée" : "Non vérifiée",
          icon: "fa-location-dot",
          tone: status.addressVerified ? "success" : "slate",
        },
        {
          id: "credit",
          label: "Crédit",
          value:
            status.creditScore != null
              ? String(status.creditScore)
              : "—",
          hint:
            status.creditScoreBand != null
              ? CREDIT_BAND_LABELS[status.creditScoreBand] ?? status.creditScoreBand
              : "Non calculé",
          icon: "fa-chart-line",
          tone:
            status.creditScoreBand === "excellent" || status.creditScoreBand === "bon"
              ? "success"
              : "info",
        },
      ]
    : [];

  if (loading) {
    return (
      <div className="account-identity">
        <div className="account-reservations__hero account-overview__hero--skeleton">
          <div className="gr-skeleton h-8 w-56" />
          <div className="gr-skeleton h-4 w-full max-w-md" />
        </div>
        <div className="account-overview__stats">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="gr-skeleton h-20 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="account-identity">
      <header className="account-reservations__hero">
        <div>
          <p className="account-reservations__eyebrow">Conformité</p>
          <h1 className="account-reservations__title">Identité (KYC)</h1>
          <p className="account-reservations__sub">
            Vérifiez votre identité pour louer en autonomie : document officiel, selfie et adresse.
            {status?.aiEnabled
              ? " Analyse automatisée activée."
              : " Mode simulation (configurez OPENAI_API_KEY pour l'IA)."}
          </p>
        </div>
        {!isVerified ? (
          <Link href="/compte/reservations" className="account-overview__cta-secondary">
            Mes réservations
          </Link>
        ) : (
          <Link href="/recherche" className="account-overview__cta">
            <i className="fas fa-search" aria-hidden /> Réserver
          </Link>
        )}
      </header>

      <div className="account-overview__stats">
        {statCards.map((card) => (
          <div key={card.id} className={`account-stat tone-${card.tone}`}>
            <span className="account-stat__icon" aria-hidden>
              <i className={`fas ${card.icon}`} />
            </span>
            <span className="account-stat__value account-stat__value--text">{card.value}</span>
            <span className="account-stat__label">{card.label}</span>
            {"hint" in card && card.hint ? (
              <span className="account-stat__hint">{card.hint}</span>
            ) : null}
          </div>
        ))}
      </div>

      {isVerified && status ? <VerifiedSummary status={status} /> : null}
      {isPending && status ? <PendingSummary status={status} /> : null}
      {isRejected && status ? (
        <RejectedSummary status={status} onRetry={() => setShowWizard(true)} />
      ) : null}

      {!isVerified && !isPending ? (
        <section className="account-card">
          <div className="account-card__head">
            <h2 className="account-card__title">Avant de commencer</h2>
          </div>
          <ul className="account-identity__requirements">
            {REQUIREMENTS.map((req) => (
              <li key={req.title}>
                <span className="account-identity__req-icon" aria-hidden>
                  <i className={`fas ${req.icon}`} />
                </span>
                <div>
                  <strong>{req.title}</strong>
                  <p>{req.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {status?.latest && (isPending || isRejected) ? (
        <section className="account-card">
          <div className="account-card__head">
            <h2 className="account-card__title">Dernière soumission</h2>
            <span className={`account-pill account-pill--${statusTone(status.latest.status)}`}>
              {STATUS_LABELS[status.latest.status] ?? status.latest.status}
            </span>
          </div>
          <dl className="account-identity__submission">
            <div>
              <dt>Document</dt>
              <dd>{DOCUMENT_LABELS[status.latest.documentType] ?? status.latest.documentType}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{formatDate(status.latest.submittedAt)}</dd>
            </div>
            <div>
              <dt>Score global</dt>
              <dd>{formatPercent(status.latest.overallScore)}</dd>
            </div>
            <div>
              <dt>Selfie / visage</dt>
              <dd>
                {formatPercent(status.latest.livenessScore)} / {formatPercent(status.latest.faceMatchScore)}
              </dd>
            </div>
          </dl>
          {parseCheckResults(status.latest.checkResults).length > 0 ? (
            <ul className="account-identity__checks account-identity__checks--compact">
              {parseCheckResults(status.latest.checkResults).map((c) => (
                <li key={c.checkType} className={c.passed ? "is-pass" : "is-fail"}>
                  <span>{CHECK_LABELS[c.checkType] ?? c.checkType}</span>
                  <span>{c.passed ? "OK" : "Échec"}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {canSubmit && !showWizard && !isVerified ? (
        <div className="account-identity__cta-block">
          <p>Complétez votre vérification en quelques minutes.</p>
          <button
            type="button"
            className="account-overview__cta"
            onClick={() => setShowWizard(true)}
          >
            <i className="fas fa-id-card" aria-hidden /> Lancer la vérification
          </button>
        </div>
      ) : null}

      {showWizard && !isVerified && !isPending ? (
        <section className="account-card account-card--wizard">
          <div className="account-card__head">
            <h2 className="account-card__title">Parcours de vérification</h2>
            {isRejected ? (
              <button
                type="button"
                className="account-card__link"
                onClick={() => setShowWizard(false)}
              >
                Masquer
              </button>
            ) : null}
          </div>
          <IdentityVerificationWizard
            variant="account"
            initialStatus={status}
            onComplete={() => void loadStatus()}
          />
        </section>
      ) : null}

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Liens utiles</h2>
        </div>
        <div className="account-quick">
          <Link href="/compte/profils">
            Profils conducteur
            <span>Conducteur principal &amp; invités</span>
          </Link>
          <Link href="/compte/securite">
            Sécurité
            <span>2FA, sessions, alertes</span>
          </Link>
          <Link href="/support">
            Aide KYC
            <span>FAQ &amp; assistance</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
