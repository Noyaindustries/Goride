"use client";

import { startRegistration } from "@simplewebauthn/browser";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { PushNotificationSetup } from "@/components/security/PushNotificationSetup";
import {
  AUTH_PROVIDER_LABELS,
  buildSecurityChecks,
  fetchSecurityAccounts,
  fetchSecurityAlerts,
  fetchSecuritySessions,
  formatSessionDate,
  securityScorePercent,
  type SecurityAccountsPayload,
  type SecurityAlertItem,
  type SecuritySessionItem,
} from "@/lib/compte/security-client";
import { notifyApiResponse, toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";

const SECURITY_TIPS = [
  {
    icon: "fa-shield-halved",
    title: "Activez la 2FA",
    desc: "Protège votre compte même si votre mot de passe est compromis.",
  },
  {
    icon: "fa-fingerprint",
    title: "Biométrie",
    desc: "Connexion rapide et sécurisée sur vos appareils de confiance.",
  },
  {
    icon: "fa-laptop",
    title: "Sessions",
    desc: "Révoquez les appareils que vous ne reconnaissez plus.",
  },
];

function alertTone(severity: string): string {
  if (severity === "critical" || severity === "high") return "danger";
  if (severity === "medium") return "warning";
  return "info";
}

export function AccountSecurity() {
  const { user, refresh, isLoaded } = useAuth();
  const [accounts, setAccounts] = useState<SecurityAccountsPayload | null>(null);
  const [sessions, setSessions] = useState<SecuritySessionItem[]>([]);
  const [alerts, setAlerts] = useState<SecurityAlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [acc, sess, al] = await Promise.all([
      fetchSecurityAccounts(),
      fetchSecuritySessions(),
      fetchSecurityAlerts(),
    ]);
    setAccounts(acc);
    setSessions(sess);
    setAlerts(al);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isLoaded && user) void load();
    else if (isLoaded) setLoading(false);
  }, [isLoaded, user, load]);

  const checks = useMemo(
    () =>
      buildSecurityChecks({
        twoFactorEnabled: accounts?.twoFactorEnabled ?? user?.twoFactorEnabled ?? false,
        biometricCount: accounts?.biometricDevices.length ?? 0,
        emailVerified: user?.emailVerified ?? false,
        phoneVerified: user?.phoneVerified ?? false,
        providersCount: accounts?.providers.length ?? 0,
      }),
    [accounts, user],
  );

  const score = useMemo(() => securityScorePercent(checks), [checks]);
  const otherSessions = sessions.filter((s) => !s.isCurrent);

  async function setup2fa() {
    setError(null);
    const res = await fetch("/api/auth/2fa/setup");
    const data = await res.json();
    if (!res.ok) {
      const msg = data.error ?? "Erreur";
      toast.error(msg);
      setError(msg);
      return;
    }
    setTotpSecret(data.secret);
    setTotpUri(data.uri);
    toastOnSuccess("Scannez le QR code dans votre application d'authentification.");
  }

  async function enable2fa() {
    if (!totpSecret) return;
    const res = await fetch("/api/auth/2fa/enable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: totpSecret, code }),
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = data.error ?? "Erreur";
      toast.error(msg);
      setError(msg);
      return;
    }
    setBackupCodes(data.backupCodes);
    const msg = "2FA activée.";
    setOk(msg);
    toastOnSuccess(msg);
    await refresh();
    await load();
  }

  async function disable2fa() {
    const res = await fetch("/api/auth/2fa/disable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password, code }),
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = data.error ?? "Erreur";
      toast.error(msg);
      setError(msg);
      return;
    }
    const msg = "2FA désactivée.";
    setOk(msg);
    toastOnSuccess(msg);
    setTotpSecret(null);
    setTotpUri(null);
    await refresh();
    await load();
  }

  async function registerBiometric() {
    setError(null);
    try {
      const optRes = await fetch("/api/auth/webauthn/register/options");
      const options = await optRes.json();
      if (!optRes.ok) throw new Error(options.error);
      const attestation = await startRegistration({ optionsJSON: options });
      const verifyRes = await fetch("/api/auth/webauthn/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response: attestation, deviceName: "Cet appareil" }),
      });
      if (!verifyRes.ok) {
        const data = await verifyRes.json();
        throw new Error(data.error);
      }
      const msg = "Empreinte / Face ID enregistré.";
      setOk(msg);
      toastOnSuccess(msg);
      await load();
    } catch (e) {
      setError(toastOnError(e, "Échec biométrique"));
    }
  }

  async function revokeSession(id: string) {
    setRevokingId(id);
    const res = await fetch(`/api/auth/sessions/${id}`, { method: "DELETE" });
    if (await notifyApiResponse(res, { successMessage: "Session révoquée." })) await load();
    setRevokingId(null);
  }

  async function revokeAllSessions() {
    const res = await fetch("/api/auth/sessions/revoke-all", { method: "POST" });
    if (await notifyApiResponse(res, { successMessage: "Autres appareils déconnectés." })) await load();
  }

  if (!isLoaded || loading) {
    return (
      <div className="account-security">
        <div className="account-reservations__hero account-overview__hero--skeleton">
          <div className="gr-skeleton h-8 w-48" />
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
        pour gérer la sécurité de votre compte.
      </p>
    );
  }

  const twoFactorOn = accounts?.twoFactorEnabled ?? user.twoFactorEnabled;

  return (
    <div className="account-security">
      <header className="account-reservations__hero">
        <div>
          <p className="account-reservations__eyebrow">Protection</p>
          <h1 className="account-reservations__title">Sécurité</h1>
          <p className="account-reservations__sub">
            Authentification forte, appareils de confiance, sessions actives et alertes en temps réel.
          </p>
        </div>
        <Link href="/compte/sessions" className="account-overview__cta-secondary">
          <i className="fas fa-laptop" aria-hidden /> Toutes les sessions
        </Link>
      </header>

      <section className="account-security__score-card">
        <div
          className="account-security__score-ring"
          style={{ "--score": String(score) } as React.CSSProperties}
        >
          <span className="account-security__score-value">{score}%</span>
          <span className="account-security__score-label">Niveau de protection</span>
        </div>
        <ul className="account-security__checks">
          {checks.map((c) => (
            <li key={c.id} className={c.done ? "is-done" : ""}>
              {c.href ? (
                <a href={c.href}>
                  <i className={`fas ${c.done ? "fa-circle-check" : "fa-circle"}`} aria-hidden />
                  {c.label}
                </a>
              ) : (
                <span>
                  <i className={`fas ${c.done ? "fa-circle-check" : "fa-circle"}`} aria-hidden />
                  {c.label}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className="account-overview__stats">
        <div className={`account-stat tone-${twoFactorOn ? "success" : "warning"}`}>
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-lock" />
          </span>
          <span className="account-stat__value account-stat__value--text">
            {twoFactorOn ? "Activée" : "Off"}
          </span>
          <span className="account-stat__label">2FA</span>
        </div>
        <div
          className={`account-stat tone-${(accounts?.biometricDevices.length ?? 0) > 0 ? "success" : "slate"}`}
        >
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-fingerprint" />
          </span>
          <span className="account-stat__value">{accounts?.biometricDevices.length ?? 0}</span>
          <span className="account-stat__label">Biométrie</span>
        </div>
        <div className={`account-stat tone-${sessions.length > 1 ? "info" : "success"}`}>
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-desktop" />
          </span>
          <span className="account-stat__value">{sessions.length}</span>
          <span className="account-stat__label">Sessions</span>
        </div>
        <div className={`account-stat tone-${alerts.length > 0 ? "warning" : "success"}`}>
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-bell" />
          </span>
          <span className="account-stat__value">{alerts.length}</span>
          <span className="account-stat__label">Alertes</span>
        </div>
      </div>

      {error ? <p className="account-identity-wizard__error">{error}</p> : null}
      {ok ? <p className="account-security__ok">{ok}</p> : null}

      {alerts.length > 0 ? (
        <section className="account-security__alerts">
          <div className="account-card__head">
            <h2 className="account-card__title">Alertes de sécurité</h2>
            <span className="account-pill account-pill--warning">{alerts.length}</span>
          </div>
          <ul>
            {alerts.slice(0, 5).map((a) => (
              <li key={a.id} className={`tone-${alertTone(a.severity)}`}>
                <strong>{a.title}</strong>
                <p>{a.message}</p>
                <time dateTime={a.createdAt}>{formatSessionDate(a.createdAt)}</time>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Vérifications du compte</h2>
        </div>
        <dl className="account-identity__metrics account-identity__metrics--in-card">
          <div>
            <dt>E-mail</dt>
            <dd>
              {user.email}
              <span className={`account-security__badge${user.emailVerified ? " is-ok" : ""}`}>
                {user.emailVerified ? "Vérifié" : "Non vérifié"}
              </span>
            </dd>
          </div>
          <div>
            <dt>Téléphone</dt>
            <dd>
              {user.phone ?? "—"}
              <span className={`account-security__badge${user.phoneVerified ? " is-ok" : ""}`}>
                {user.phoneVerified ? "Vérifié" : "Non vérifié"}
              </span>
            </dd>
          </div>
          <div>
            <dt>Identité KYC</dt>
            <dd>
              <Link href="/compte/identite" className="account-card__link">
                {user.identityStatus === "verifie"
                  ? "Vérifiée"
                  : user.identityStatus === "en_cours"
                    ? "En cours"
                    : "À compléter"}
              </Link>
            </dd>
          </div>
          <div>
            <dt>Rôle</dt>
            <dd className="capitalize">{user.role}</dd>
          </div>
        </dl>
      </section>

      <section id="securite-2fa" className="account-card account-card--wizard">
        <div className="account-card__head">
          <h2 className="account-card__title">Authentification à deux facteurs (2FA)</h2>
          <span className={`account-pill account-pill--${twoFactorOn ? "success" : "warning"}`}>
            {twoFactorOn ? "Activée" : "Désactivée"}
          </span>
        </div>
        <p className="account-security__section-desc">
          Code à usage unique via Google Authenticator, Authy ou équivalent.
        </p>
        {!twoFactorOn ? (
          <div className="account-security__panel-body">
            {!totpSecret ? (
              <button
                type="button"
                onClick={() => void setup2fa()}
                className="account-overview__cta account-overview__cta--inline"
              >
                <i className="fas fa-qrcode" aria-hidden /> Configurer la 2FA
              </button>
            ) : (
              <>
                {totpUri ? (
                  <p className="account-security__totp-uri">
                    Scannez ce lien dans votre app :{" "}
                    <code className="account-referral__code">{totpUri}</code>
                  </p>
                ) : null}
                <label className="account-identity-wizard__label" htmlFor="totp-code">
                  Code à 6 chiffres
                </label>
                <input
                  id="totp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="account-identity-wizard__input"
                />
                <button
                  type="button"
                  onClick={() => void enable2fa()}
                  className="account-overview__cta account-overview__cta--inline"
                >
                  Activer la 2FA
                </button>
              </>
            )}
            {backupCodes ? (
              <div className="account-security__backup">
                <p className="account-security__backup-title">Codes de secours — conservez-les</p>
                <code>{backupCodes.join(" · ")}</code>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="account-security__panel-body">
            <label className="account-identity-wizard__label" htmlFor="disable-pwd">
              Mot de passe
            </label>
            <input
              id="disable-pwd"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="account-identity-wizard__input"
            />
            <label className="account-identity-wizard__label" htmlFor="disable-code">
              Code 2FA actuel
            </label>
            <input
              id="disable-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="account-identity-wizard__input"
            />
            <button
              type="button"
              onClick={() => void disable2fa()}
              className="account-profiles__use-btn account-security__danger-btn"
            >
              Désactiver la 2FA
            </button>
          </div>
        )}
      </section>

      <section id="securite-biometrie" className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Biométrie (Face ID / empreinte)</h2>
        </div>
        <p className="account-security__section-desc">
          Connexion sans mot de passe sur les appareils compatibles WebAuthn.
        </p>
        {accounts?.biometricDevices.length ? (
          <ul className="account-profiles__list account-profiles__list--compact">
            {accounts.biometricDevices.map((d) => (
              <li key={d.id} className="account-security__device-row">
                <i className="fas fa-mobile-screen" aria-hidden />
                <span>{d.deviceName ?? "Appareil enregistré"}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="account-card__empty">Aucun appareil biométrique enregistré.</p>
        )}
        <button
          type="button"
          onClick={() => void registerBiometric()}
          className="account-overview__cta account-overview__cta--inline"
        >
          <i className="fas fa-fingerprint" aria-hidden /> Ajouter cet appareil
        </button>
      </section>

      <section id="securite-comptes" className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Méthodes de connexion</h2>
        </div>
        {accounts?.providers.length ? (
          <ul className="account-security__providers">
            {accounts.providers.map((p) => (
              <li key={p}>
                <i className="fas fa-link" aria-hidden />
                {AUTH_PROVIDER_LABELS[p] ?? p}
              </li>
            ))}
          </ul>
        ) : (
          <p className="account-card__empty">Connexion par e-mail et mot de passe uniquement.</p>
        )}
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Notifications push</h2>
        </div>
        <div className="account-security__push">
          <PushNotificationSetup />
        </div>
      </section>

      <section id="securite-sessions" className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Sessions actives</h2>
          <Link href="/compte/sessions" className="account-card__link">
            Gérer tout
          </Link>
        </div>
        {otherSessions.length > 0 ? (
          <button
            type="button"
            onClick={() => void revokeAllSessions()}
            className="account-security__danger-btn account-security__revoke-all"
          >
            Déconnecter les autres appareils
          </button>
        ) : null}
        <ul className="account-security__sessions">
          {sessions.slice(0, 5).map((s) => (
            <li key={s.id} className={s.isCurrent ? "is-current" : ""}>
              <div className="account-security__session-main">
                <i className={`fas ${s.isCurrent ? "fa-circle-check" : "fa-laptop"}`} aria-hidden />
                <div>
                  <strong>{s.deviceLabel ?? "Appareil"}</strong>
                  <span>Dernière activité : {formatSessionDate(s.lastActiveAt)}</span>
                </div>
              </div>
              {s.isCurrent ? (
                <span className="account-pill account-pill--success">Actuelle</span>
              ) : (
                <button
                  type="button"
                  className="account-profiles__use-btn account-security__danger-btn"
                  disabled={revokingId === s.id}
                  onClick={() => void revokeSession(s.id)}
                >
                  {revokingId === s.id ? "…" : "Révoquer"}
                </button>
              )}
            </li>
          ))}
        </ul>
        {sessions.length === 0 ? (
          <p className="account-card__empty">Aucune session enregistrée.</p>
        ) : null}
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Bonnes pratiques</h2>
        </div>
        <ul className="account-identity__requirements">
          {SECURITY_TIPS.map((t) => (
            <li key={t.title}>
              <span className="account-identity__req-icon" aria-hidden>
                <i className={`fas ${t.icon}`} />
              </span>
              <div>
                <strong>{t.title}</strong>
                <p>{t.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Liens utiles</h2>
        </div>
        <div className="account-quick">
          <Link href="/compte/sessions">
            Sessions
            <span>Tous les appareils connectés</span>
          </Link>
          <Link href="/compte/confidentialite">
            Confidentialité
            <span>RGPD &amp; export de données</span>
          </Link>
          <Link href="/compte/identite">
            Identité (KYC)
            <span>Vérification documentaire</span>
          </Link>
          <Link href="/support">
            Aide sécurité
            <span>Support &amp; FAQ</span>
          </Link>
        </div>
      </section>

      {process.env.NODE_ENV !== "production" ? (
        <section className="account-card account-card--muted">
          <div className="account-card__head">
            <h2 className="account-card__title">SSO entreprise (démo)</h2>
          </div>
          <p className="account-security__section-desc">
            Environnement de développement uniquement.{" "}
            <a
              href="/api/auth/sso/goride-demo?demo=1&email=admin@demo.goride.fr"
              className="account-card__link"
            >
              Connexion démo GoRide Entreprise
            </a>
          </p>
        </section>
      ) : null}
    </div>
  );
}
