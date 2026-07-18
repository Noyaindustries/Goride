"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { PROFILE_LABELS } from "@/lib/auth/constants";
import {
  PROFILE_TYPE_META,
  fetchUserProfiles,
  profileStats,
  type UserProfileItem,
} from "@/lib/compte/profiles-client";
import { notifyApiResponse } from "@/lib/action-feedback";
import type { ProfileType } from "@prisma/client";

const PROFILE_BENEFITS = [
  {
    icon: "fa-receipt",
    title: "Facturation adaptée",
    desc: "Coordonnées et mentions légales selon le profil actif.",
  },
  {
    icon: "fa-car-side",
    title: "Réservations ciblées",
    desc: "Préférences et historique associés au contexte choisi.",
  },
  {
    icon: "fa-building",
    title: "Compte entreprise",
    desc: "Profil professionnel avec raison sociale pour vos équipes.",
  },
];

export function AccountProfiles() {
  const { user, refresh, isLoaded } = useAuth();
  const [profiles, setProfiles] = useState<UserProfileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [newType, setNewType] = useState<ProfileType>("personnel");
  const [newLabel, setNewLabel] = useState("");
  const [newCompany, setNewCompany] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const list = await fetchUserProfiles();
    setProfiles(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isLoaded && user) void load();
    else if (isLoaded) setLoading(false);
  }, [isLoaded, user, load]);

  const stats = useMemo(() => profileStats(profiles), [profiles]);
  const activeMeta = stats.active
    ? PROFILE_TYPE_META[stats.active.type] ?? PROFILE_TYPE_META.personnel
    : null;

  async function switchProfile(profileId: string) {
    setSwitchingId(profileId);
    const res = await fetch("/api/auth/profiles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId }),
    });
    if (await notifyApiResponse(res, { successMessage: "Profil actif mis à jour." })) {
      await load();
      await refresh();
    }
    setSwitchingId(null);
  }

  async function createProfile(e: React.FormEvent) {
    e.preventDefault();
    const label = newLabel.trim();
    if (!label) {
      setCreateError("Indiquez un libellé pour le profil.");
      return;
    }
    setCreating(true);
    setCreateError(null);
    const res = await fetch("/api/auth/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: newType,
        label,
        companyName: newType === "professionnel" ? newCompany.trim() || undefined : undefined,
      }),
    });
    if (await notifyApiResponse(res, { successMessage: "Profil créé." })) {
      setNewLabel("");
      setNewCompany("");
      setShowCreate(false);
      await load();
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setCreateError(data.error ?? "Impossible de créer le profil.");
    }
    setCreating(false);
  }

  if (!isLoaded || loading) {
    return (
      <div className="account-profiles">
        <div className="account-reservations__hero account-overview__hero--skeleton">
          <div className="gr-skeleton h-8 w-48" />
          <div className="gr-skeleton h-4 w-full max-w-md" />
        </div>
        <div className="account-overview__stats">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="gr-skeleton h-20 rounded-xl" />
          ))}
        </div>
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="gr-skeleton h-28 rounded-2xl" />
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
        pour gérer vos profils.
      </p>
    );
  }

  return (
    <div className="account-profiles">
      <header className="account-reservations__hero">
        <div>
          <p className="account-reservations__eyebrow">Compte</p>
          <h1 className="account-reservations__title">Profils</h1>
          <p className="account-reservations__sub">
            Basculez entre usage personnel et professionnel. Chaque profil adapte vos réservations
            et votre facturation.
          </p>
        </div>
        <button
          type="button"
          className="account-overview__cta"
          onClick={() => setShowCreate((v) => !v)}
        >
          <i className={`fas ${showCreate ? "fa-times" : "fa-plus"}`} aria-hidden />
          {showCreate ? "Annuler" : "Nouveau profil"}
        </button>
      </header>

      <div className="account-overview__stats">
        <div className={`account-stat tone-${activeMeta?.tone ?? "gold"}`}>
          <span className="account-stat__icon" aria-hidden>
            <i className={`fas ${activeMeta?.icon ?? "fa-user-check"}`} />
          </span>
          <span className="account-stat__value account-stat__value--text">
            {stats.active?.label ?? "—"}
          </span>
          <span className="account-stat__label">Profil actif</span>
          <span className="account-stat__hint">
            {stats.active
              ? PROFILE_TYPE_META[stats.active.type]?.label ?? stats.active.type
              : "Non défini"}
          </span>
        </div>
        <div className="account-stat tone-gold">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-user" />
          </span>
          <span className="account-stat__value">{stats.personal}</span>
          <span className="account-stat__label">Personnel</span>
        </div>
        <div className="account-stat tone-violet">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-briefcase" />
          </span>
          <span className="account-stat__value">{stats.pro}</span>
          <span className="account-stat__label">Professionnel</span>
        </div>
        <div className="account-stat tone-slate">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-layer-group" />
          </span>
          <span className="account-stat__value">{stats.total}</span>
          <span className="account-stat__label">Total profils</span>
        </div>
      </div>

      {stats.active ? (
        <section
          className={`account-profiles__spotlight tone-${PROFILE_TYPE_META[stats.active.type]?.tone ?? "gold"}`}
        >
          <div className="account-profiles__spotlight-main">
            <span className="account-profiles__spotlight-icon" aria-hidden>
              <i className={`fas ${activeMeta?.icon ?? "fa-user"}`} />
            </span>
            <div>
              <p className="account-profiles__spotlight-eyebrow">Profil utilisé actuellement</p>
              <h2 className="account-profiles__spotlight-title">{stats.active.label}</h2>
              <p className="account-profiles__spotlight-desc">
                {activeMeta?.desc}
                {stats.active.companyName ? (
                  <>
                    {" "}
                    · <strong>{stats.active.companyName}</strong>
                  </>
                ) : null}
              </p>
            </div>
          </div>
          <span className="account-pill account-pill--success">Actif</span>
        </section>
      ) : null}

      {showCreate ? (
        <section className="account-card account-card--wizard">
          <div className="account-card__head">
            <h2 className="account-card__title">Créer un profil</h2>
          </div>
          <form className="account-profiles__form" onSubmit={(e) => void createProfile(e)}>
            {createError ? (
              <p className="account-identity-wizard__error">{createError}</p>
            ) : null}
            <label className="account-identity-wizard__label">Type</label>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as ProfileType)}
              className="account-identity-wizard__input"
              aria-label="Type de profil"
            >
              {Object.entries(PROFILE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            <label className="account-identity-wizard__label">Libellé affiché</label>
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder={
                newType === "professionnel" ? "Ex. Flotte commerciale Abidjan" : "Ex. Vacances famille"
              }
              className="account-identity-wizard__input"
              maxLength={80}
            />
            {newType === "professionnel" ? (
              <>
                <label className="account-identity-wizard__label">Raison sociale (optionnel)</label>
                <input
                  type="text"
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  placeholder="Ex. GoRide SARL"
                  className="account-identity-wizard__input"
                  maxLength={120}
                />
              </>
            ) : null}
            <div className="account-identity-wizard__actions">
              <button
                type="submit"
                disabled={creating}
                className="account-overview__cta account-overview__cta--inline"
              >
                {creating ? "Création…" : "Créer le profil"}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Mes profils</h2>
          <span className="account-card__link">{profiles.length} enregistré(s)</span>
        </div>
        {profiles.length === 0 ? (
          <div className="account-card__empty account-card__empty--rich">
            <p>Aucun profil configuré.</p>
            <button
              type="button"
              className="account-overview__cta account-overview__cta--inline"
              onClick={() => setShowCreate(true)}
            >
              Créer mon premier profil
            </button>
          </div>
        ) : (
          <ul className="account-profiles__list">
            {profiles.map((p) => {
              const meta = PROFILE_TYPE_META[p.type] ?? PROFILE_TYPE_META.personnel;
              return (
                <li
                  key={p.id}
                  className={`account-profiles__card tone-${meta.tone}${p.isDefault ? " is-active" : ""}`}
                >
                  <div className="account-profiles__card-head">
                    <span className="account-profiles__card-icon" aria-hidden>
                      <i className={`fas ${meta.icon}`} />
                    </span>
                    <div className="account-profiles__card-text">
                      <strong>{p.label}</strong>
                      <span>
                        {meta.label}
                        {p.companyName ? ` · ${p.companyName}` : ""}
                      </span>
                    </div>
                    {p.isDefault ? (
                      <span className="account-pill account-pill--success">Actif</span>
                    ) : (
                      <button
                        type="button"
                        className="account-profiles__use-btn"
                        disabled={switchingId === p.id}
                        onClick={() => void switchProfile(p.id)}
                      >
                        {switchingId === p.id ? "…" : "Utiliser"}
                      </button>
                    )}
                  </div>
                  <p className="account-profiles__card-desc">{meta.desc}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">À quoi servent les profils ?</h2>
        </div>
        <ul className="account-identity__requirements">
          {PROFILE_BENEFITS.map((b) => (
            <li key={b.title}>
              <span className="account-identity__req-icon" aria-hidden>
                <i className={`fas ${b.icon}`} />
              </span>
              <div>
                <strong>{b.title}</strong>
                <p>{b.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Comparer les types</h2>
        </div>
        <div className="account-profiles__compare">
          {Object.entries(PROFILE_TYPE_META).map(([type, meta]) => (
            <div key={type} className={`account-profiles__compare-col tone-${meta.tone}`}>
              <span className="account-profiles__compare-icon" aria-hidden>
                <i className={`fas ${meta.icon}`} />
              </span>
              <h3>{meta.label}</h3>
              <p>{meta.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Liens utiles</h2>
        </div>
        <div className="account-quick">
          <Link href="/compte/identite">
            Identité (KYC)
            <span>Permis &amp; pièce d&apos;identité</span>
          </Link>
          <Link href="/compte/reservations">
            Mes réservations
            <span>Historique &amp; locations</span>
          </Link>
          <Link href="/compte/securite">
            Sécurité
            <span>2FA &amp; sessions</span>
          </Link>
          <Link href="/recherche">
            Réserver
            <span>Nouvelle location</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
