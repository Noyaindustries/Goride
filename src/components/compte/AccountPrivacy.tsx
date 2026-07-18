"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  DATA_CATEGORY_LABELS,
  GDPR_RIGHTS,
  consentSummary,
  downloadJsonExport,
  fetchPrivacyConsent,
  fetchPrivacyPolicy,
  type PrivacyConsent,
  type PrivacyPolicyMeta,
} from "@/lib/compte/privacy-client";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";

type ConsentToggleProps = {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

function ConsentToggle({ id, label, description, checked, onChange }: ConsentToggleProps) {
  return (
    <label htmlFor={id} className="account-privacy__toggle">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="account-privacy__toggle-ui" aria-hidden />
      <span className="account-privacy__toggle-text">
        <strong>{label}</strong>
        <span>{description}</span>
      </span>
    </label>
  );
}

export function AccountPrivacy() {
  const { user, isLoaded } = useAuth();
  const [consent, setConsent] = useState<PrivacyConsent | null>(null);
  const [policy, setPolicy] = useState<PrivacyPolicyMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportJson, setExportJson] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [c, p] = await Promise.all([fetchPrivacyConsent(), fetchPrivacyPolicy()]);
    setConsent(c);
    setPolicy(p);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isLoaded && user) void load();
    else if (isLoaded) setLoading(false);
  }, [isLoaded, user, load]);

  const summary = useMemo(() => consentSummary(consent), [consent]);

  async function save() {
    if (!consent) return;
    setSaving(true);
    setMessage(null);
    const res = await fetch("/api/privacy/consent", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        marketing: consent.marketing,
        analytics: consent.analytics,
        ccpaDoNotSell: consent.ccpaDoNotSell,
      }),
    });
    setSaving(false);
    if (res.ok) {
      const msg = "Préférences enregistrées et journalisées.";
      setMessage(msg);
      toastOnSuccess(msg);
      await load();
    } else {
      const msg = "Enregistrement impossible.";
      setMessage(msg);
      toast.error(msg);
    }
  }

  async function exportData() {
    setExporting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/privacy/export", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error((data as { error?: string }).error ?? "Export impossible.");
      const json = JSON.stringify(data, null, 2);
      setExportJson(json);
      const msg = "Export RGPD / CCPA généré.";
      setMessage(msg);
      toastOnSuccess(msg);
    } catch (e) {
      const msg = toastOnError(e, "Export impossible.");
      setMessage(msg);
    } finally {
      setExporting(false);
    }
  }

  async function requestDelete() {
    if (
      !confirm(
        "Demander la suppression définitive de votre compte ? Cette action est irréversible après traitement (sous 30 jours).",
      )
    ) {
      return;
    }
    setSaving(true);
    const res = await fetch("/api/privacy/delete-request", { method: "POST" });
    const data = (await res.json()) as { message?: string; error?: string };
    setSaving(false);
    const msg = data.message ?? (res.ok ? "Demande envoyée." : data.error ?? "Erreur");
    if (res.ok) toastOnSuccess(msg);
    else toast.error(msg);
    setMessage(msg);
  }

  if (!isLoaded || loading) {
    return (
      <div className="account-privacy">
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

  if (!user) {
    return (
      <p className="text-sm text-zinc-600">
        <Link href="/sign-in" className="text-emerald-700 hover:underline">
          Connectez-vous
        </Link>{" "}
        pour gérer vos données personnelles.
      </p>
    );
  }

  if (!consent) {
    return <p className="text-sm text-zinc-500">Impossible de charger vos préférences.</p>;
  }

  return (
    <div className="account-privacy">
      <header className="account-reservations__hero">
        <div>
          <p className="account-reservations__eyebrow">Données personnelles</p>
          <h1 className="account-reservations__title">Confidentialité</h1>
          <p className="account-reservations__sub">
            Consentements RGPD &amp; CCPA, export de vos données et demande de suppression.
            Consultez aussi nos{" "}
            <Link href="/legal/politique-confidentialite" className="account-card__link">
              politiques légales
            </Link>
            .
          </p>
        </div>
        <Link href="/compte/securite" className="account-overview__cta-secondary">
          <i className="fas fa-shield-halved" aria-hidden /> Sécurité
        </Link>
      </header>

      {message ? <p className="account-security__ok">{message}</p> : null}

      {policy ? (
        <section className="account-privacy__policy-card">
          <div className="account-privacy__policy-head">
            <span className="account-privacy__policy-icon" aria-hidden>
              <i className="fas fa-scale-balanced" />
            </span>
            <div>
              <h2 className="account-privacy__policy-title">Responsable de traitement</h2>
              <p className="account-privacy__policy-desc">
                {policy.gdpr.controller} — DPO :{" "}
                <a href={`mailto:${policy.gdpr.dpoEmail}`}>{policy.gdpr.dpoEmail}</a>
              </p>
              <p className="account-privacy__policy-meta">
                Conservation max. {policy.gdpr.retentionDays} jours · CGU v{policy.termsVersion} ·
                Confidentialité v{policy.privacyVersion}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      <div className="account-overview__stats">
        <div className="account-stat tone-gold">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-toggle-on" />
          </span>
          <span className="account-stat__value">
            {summary.active}/{summary.total}
          </span>
          <span className="account-stat__label">Préférences actives</span>
        </div>
        <div className={`account-stat tone-${summary.ccpaProtected ? "success" : "slate"}`}>
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-hand" />
          </span>
          <span className="account-stat__value account-stat__value--text">
            {summary.ccpaProtected ? "Oui" : "Non"}
          </span>
          <span className="account-stat__label">CCPA — Ne pas vendre</span>
        </div>
        <div className={`account-stat tone-${summary.marketingOff ? "success" : "warning"}`}>
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-envelope" />
          </span>
          <span className="account-stat__value account-stat__value--text">
            {consent.marketing ? "On" : "Off"}
          </span>
          <span className="account-stat__label">Marketing</span>
        </div>
        <div className={`account-stat tone-${summary.analyticsOff ? "success" : "info"}`}>
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-chart-pie" />
          </span>
          <span className="account-stat__value account-stat__value--text">
            {consent.analytics ? "On" : "Off"}
          </span>
          <span className="account-stat__label">Analytics</span>
        </div>
      </div>

      <section id="securite-consentements" className="account-card account-card--wizard">
        <div className="account-card__head">
          <h2 className="account-card__title">Consentements</h2>
        </div>
        <p className="account-security__section-desc">
          Chaque modification est enregistrée dans le journal d&apos;audit pour conformité RGPD.
        </p>
        <div className="account-privacy__toggles">
          <ConsentToggle
            id="consent-marketing"
            label="Communications marketing"
            description="E-mails et offres personnalisées (base légale : consentement)."
            checked={consent.marketing}
            onChange={(marketing) => setConsent({ ...consent, marketing })}
          />
          <ConsentToggle
            id="consent-analytics"
            label="Mesure d'audience (analytics)"
            description="Statistiques d'utilisation pour améliorer le service."
            checked={consent.analytics}
            onChange={(analytics) => setConsent({ ...consent, analytics })}
          />
          <ConsentToggle
            id="consent-ccpa"
            label="CCPA — Ne pas vendre / partager"
            description="Exerce votre droit de refus de vente de données (Californie)."
            checked={consent.ccpaDoNotSell}
            onChange={(ccpaDoNotSell) => setConsent({ ...consent, ccpaDoNotSell })}
          />
        </div>
        <div className="account-identity-wizard__actions account-privacy__save-row">
          <button
            type="button"
            disabled={saving}
            onClick={() => void save()}
            className="account-overview__cta account-overview__cta--inline"
          >
            {saving ? "Enregistrement…" : "Enregistrer les préférences"}
          </button>
        </div>
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Vos droits (RGPD / CCPA)</h2>
        </div>
        <div className="account-privacy__rights">
          {GDPR_RIGHTS.map((right) => (
            <div key={right.id} className="account-privacy__right-card">
              <span className="account-privacy__right-icon" aria-hidden>
                <i className={`fas ${right.icon}`} />
              </span>
              <h3>{right.title}</h3>
              <p>{right.desc}</p>
              {right.action === "export" ? (
                <button
                  type="button"
                  disabled={exporting}
                  className="account-profiles__use-btn"
                  onClick={() => void exportData()}
                >
                  Exporter
                </button>
              ) : right.action === "delete" ? (
                <button
                  type="button"
                  disabled={saving}
                  className="account-profiles__use-btn account-security__danger-btn"
                  onClick={() => void requestDelete()}
                >
                  Demander suppression
                </button>
              ) : right.action === "profile" ? (
                <Link href="/compte/profils" className="account-card__link">
                  Mon profil →
                </Link>
              ) : (
                <a href="#securite-consentements" className="account-card__link">
                  Gérer →
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Export de données</h2>
        </div>
        <p className="account-security__section-desc">
          Téléchargez une copie de vos réservations, consentements, sessions et vérifications
          d&apos;identité (données sensibles masquées).
        </p>
        <div className="account-identity-wizard__actions account-privacy__save-row">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void exportData()}
            className="account-overview__cta account-overview__cta--inline"
          >
            <i className="fas fa-file-export" aria-hidden />
            {exporting ? "Génération…" : "Générer l'export"}
          </button>
          {exportJson ? (
            <button
              type="button"
              className="account-overview__cta-secondary"
              onClick={() => downloadJsonExport(exportJson)}
            >
              <i className="fas fa-download" aria-hidden /> Télécharger JSON
            </button>
          ) : null}
        </div>
        {exportJson ? (
          <details className="account-identity-wizard__ocr account-privacy__export-preview">
            <summary>Aperçu de l&apos;export ({exportJson.length.toLocaleString("fr-FR")} caractères)</summary>
            <pre>{exportJson}</pre>
          </details>
        ) : null}
      </section>

      {policy?.ccpa.categoriesCollected.length ? (
        <section className="account-card">
          <div className="account-card__head">
            <h2 className="account-card__title">Catégories de données collectées</h2>
          </div>
          <ul className="account-privacy__categories">
            {policy.ccpa.categoriesCollected.map((cat) => (
              <li key={cat}>
                <i className="fas fa-database" aria-hidden />
                {DATA_CATEGORY_LABELS[cat] ?? cat}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="account-card account-privacy__encryption">
        <div className="account-card__head">
          <h2 className="account-card__title">Sécurité des données</h2>
        </div>
        <ul className="account-identity__requirements">
          <li>
            <span className="account-identity__req-icon" aria-hidden>
              <i className="fas fa-lock" />
            </span>
            <div>
              <strong>Chiffrement au repos</strong>
              <p>Secrets 2FA et jetons OAuth protégés en AES-256-GCM.</p>
            </div>
          </li>
          <li>
            <span className="account-identity__req-icon" aria-hidden>
              <i className="fas fa-id-card" />
            </span>
            <div>
              <strong>Documents KYC</strong>
              <p>Stockage sécurisé, accès limité aux processus de vérification autorisés.</p>
            </div>
          </li>
          <li>
            <span className="account-identity__req-icon" aria-hidden>
              <i className="fas fa-clipboard-list" />
            </span>
            <div>
              <strong>Journal d&apos;audit</strong>
              <p>Consentements et demandes d&apos;export / suppression tracés.</p>
            </div>
          </li>
        </ul>
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Documents légaux</h2>
        </div>
        <div className="account-quick">
          <Link href="/legal/politique-confidentialite">
            Politique de confidentialité
            <span>Version {policy?.privacyVersion ?? "—"}</span>
          </Link>
          <Link href="/legal/politique-cookies">
            Politique de cookies
            <span>Gestion des traceurs</span>
          </Link>
          <Link href="/legal/conditions-utilisation">
            Conditions d&apos;utilisation
            <span>Version {policy?.termsVersion ?? "—"}</span>
          </Link>
          <Link href="/support">
            Contacter le DPO
            <span>{policy?.gdpr.dpoEmail ?? "Support"}</span>
          </Link>
        </div>
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Liens utiles</h2>
        </div>
        <div className="account-quick">
          <Link href="/compte/identite">
            Identité (KYC)
            <span>Rectifier mes pièces</span>
          </Link>
          <Link href="/compte/sessions">
            Sessions
            <span>Appareils connectés</span>
          </Link>
          <Link href="/compte/securite">
            Sécurité
            <span>2FA &amp; biométrie</span>
          </Link>
          <Link href="/compte">
            Vue d&apos;ensemble
            <span>Mon compte</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
