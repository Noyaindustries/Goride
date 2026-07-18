"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  fetchSecuritySessions,
  formatSessionDate,
  sessionDeviceIcon,
  sessionStats,
  type AccountSessionItem,
} from "@/lib/compte/sessions-client";
import { notifyApiResponse } from "@/lib/action-feedback";

const SESSION_TIPS = [
  {
    icon: "fa-shield-halved",
    title: "Sécurisez votre compte",
    desc: "Activez la 2FA et la biométrie depuis la page Sécurité.",
  },
  {
    icon: "fa-triangle-exclamation",
    title: "Session inconnue ?",
    desc: "Révoquez immédiatement tout appareil que vous ne reconnaissez pas.",
  },
  {
    icon: "fa-right-from-bracket",
    title: "Déconnexion globale",
    desc: "Déconnectez tous les autres appareils en un clic si vous changez de mot de passe.",
  },
];

export function AccountSessions() {
  const { user, isLoaded } = useAuth();
  const [sessions, setSessions] = useState<AccountSessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setSessions(await fetchSecuritySessions());
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isLoaded && user) void load();
    else if (isLoaded) setLoading(false);
  }, [isLoaded, user, load]);

  const stats = useMemo(() => sessionStats(sessions), [sessions]);
  const currentSession = sessions.find((s) => s.isCurrent);
  const otherSessions = sessions.filter((s) => !s.isCurrent);

  async function revoke(id: string) {
    setRevokingId(id);
    const res = await fetch(`/api/auth/sessions/${id}`, { method: "DELETE" });
    if (await notifyApiResponse(res, { successMessage: "Session révoquée." })) await load();
    setRevokingId(null);
  }

  async function revokeAll() {
    if (!confirm("Déconnecter tous les autres appareils ?")) return;
    setRevokingAll(true);
    const res = await fetch("/api/auth/sessions/revoke-all", { method: "POST" });
    if (await notifyApiResponse(res, { successMessage: "Autres appareils déconnectés." })) await load();
    setRevokingAll(false);
  }

  if (!isLoaded || loading) {
    return (
      <div className="account-sessions">
        <div className="account-reservations__hero account-overview__hero--skeleton">
          <div className="gr-skeleton h-8 w-48" />
          <div className="gr-skeleton h-4 w-full max-w-md" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="gr-skeleton h-20 rounded-2xl" />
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
        pour gérer vos sessions.
      </p>
    );
  }

  return (
    <div className="account-sessions">
      <header className="account-reservations__hero">
        <div>
          <p className="account-reservations__eyebrow">Accès</p>
          <h1 className="account-reservations__title">Sessions</h1>
          <p className="account-reservations__sub">
            Appareils connectés à votre compte. Révoquez les sessions que vous ne reconnaissez pas.
          </p>
        </div>
        <Link href="/compte/securite" className="account-overview__cta-secondary">
          <i className="fas fa-shield-halved" aria-hidden /> Sécurité
        </Link>
      </header>

      <div className="account-overview__stats">
        <div className="account-stat tone-gold">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-layer-group" />
          </span>
          <span className="account-stat__value">{stats.total}</span>
          <span className="account-stat__label">Sessions</span>
        </div>
        <div className="account-stat tone-success">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-circle-check" />
          </span>
          <span className="account-stat__value">{stats.current}</span>
          <span className="account-stat__label">Actuelle</span>
        </div>
        <div className={`account-stat tone-${stats.others > 0 ? "info" : "slate"}`}>
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-laptop" />
          </span>
          <span className="account-stat__value">{stats.others}</span>
          <span className="account-stat__label">Autres appareils</span>
        </div>
        <div className="account-stat tone-slate">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-clock" />
          </span>
          <span className="account-stat__value account-stat__value--text">
            {currentSession ? "OK" : "—"}
          </span>
          <span className="account-stat__label">Cet appareil</span>
        </div>
      </div>

      {currentSession ? (
        <section className="account-sessions__current">
          <div className="account-sessions__session-main">
            <span className="account-sessions__session-icon" aria-hidden>
              <i className={`fas ${sessionDeviceIcon(currentSession.deviceLabel)}`} />
            </span>
            <div>
              <p className="account-sessions__current-eyebrow">Vous êtes ici</p>
              <h2 className="account-sessions__current-title">
                {currentSession.deviceLabel ?? "Appareil actuel"}
              </h2>
              <p className="account-sessions__current-meta">
                Dernière activité : {formatSessionDate(currentSession.lastActiveAt)}
                <br />
                Connecté depuis le {formatSessionDate(currentSession.createdAt)}
              </p>
            </div>
          </div>
          <span className="account-pill account-pill--success">Session actuelle</span>
        </section>
      ) : null}

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Tous les appareils</h2>
          {otherSessions.length > 0 ? (
            <button
              type="button"
              className="account-card__link account-security__danger-btn"
              disabled={revokingAll}
              onClick={() => void revokeAll()}
            >
              {revokingAll ? "…" : "Déconnecter les autres"}
            </button>
          ) : null}
        </div>

        {sessions.length === 0 ? (
          <div className="account-card__empty account-card__empty--rich">
            <p>Aucune session enregistrée.</p>
          </div>
        ) : (
          <ul className="account-security__sessions">
            {sessions.map((s) => (
              <li key={s.id} className={s.isCurrent ? "is-current" : ""}>
                <div className="account-security__session-main">
                  <i className={`fas ${sessionDeviceIcon(s.deviceLabel)}`} aria-hidden />
                  <div>
                    <strong>{s.deviceLabel ?? "Appareil"}</strong>
                    <span>
                      Activité : {formatSessionDate(s.lastActiveAt)} · Créée le{" "}
                      {formatSessionDate(s.createdAt)}
                    </span>
                  </div>
                </div>
                {s.isCurrent ? (
                  <span className="account-pill account-pill--success">Actuelle</span>
                ) : (
                  <button
                    type="button"
                    className="account-profiles__use-btn account-security__danger-btn"
                    disabled={revokingId === s.id}
                    onClick={() => void revoke(s.id)}
                  >
                    {revokingId === s.id ? "…" : "Révoquer"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Bonnes pratiques</h2>
        </div>
        <ul className="account-identity__requirements">
          {SESSION_TIPS.map((t) => (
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
          <Link href="/compte/securite">
            Sécurité
            <span>2FA, biométrie, alertes</span>
          </Link>
          <Link href="/compte/confidentialite">
            Confidentialité
            <span>Données &amp; export</span>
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
