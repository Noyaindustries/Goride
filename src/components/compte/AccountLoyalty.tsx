"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  LEDGER_REASON_LABELS,
  LOYALTY_BENEFITS,
  fetchLoyaltyData,
  fetchReferralData,
  filterLedger,
  formatLedgerDate,
  loyaltyStats,
  type LedgerFilter,
  type LoyaltyPayload,
  type ReferralPayload,
} from "@/lib/compte/loyalty-client";
import { toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";

const LEDGER_FILTERS: { id: LedgerFilter; label: string }[] = [
  { id: "all", label: "Tout" },
  { id: "earned", label: "Gains" },
  { id: "spent", label: "Utilisations" },
];

export function AccountLoyalty() {
  const { user, isLoaded } = useAuth();
  const [loyalty, setLoyalty] = useState<LoyaltyPayload | null>(null);
  const [referral, setReferral] = useState<ReferralPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>("all");
  const [copied, setCopied] = useState<"code" | "link" | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [l, r] = await Promise.all([fetchLoyaltyData(), fetchReferralData()]);
    setLoyalty(l);
    setReferral(r);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isLoaded && user) void load();
    else if (isLoaded) setLoading(false);
  }, [isLoaded, user, load]);

  const stats = useMemo(() => loyaltyStats(loyalty, referral), [loyalty, referral]);
  const filteredLedger = useMemo(
    () => filterLedger(loyalty?.ledger ?? [], ledgerFilter),
    [loyalty?.ledger, ledgerFilter],
  );

  async function copyText(text: string, kind: "code" | "link") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      toastOnSuccess(kind === "code" ? "Code copié." : "Lien copié.");
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Copie impossible sur cet appareil.");
    }
  }

  if (!isLoaded || loading) {
    return (
      <div className="account-loyalty">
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
        pour voir vos avantages fidélité.
      </p>
    );
  }

  return (
    <div className="account-loyalty">
      <header className="account-reservations__hero">
        <div>
          <p className="account-reservations__eyebrow">Avantages</p>
          <h1 className="account-reservations__title">Fidélité &amp; parrainage</h1>
          <p className="account-reservations__sub">
            Cumulez des points à chaque location, utilisez-les sur vos prochaines réservations et
            parrainez vos proches.
          </p>
        </div>
        <Link href="/recherche" className="account-overview__cta">
          <i className="fas fa-search" aria-hidden /> Réserver
        </Link>
      </header>

      <section className="account-loyalty__balance-card">
        <div className="account-loyalty__balance-main">
          <p className="account-loyalty__balance-eyebrow">Solde actuel</p>
          <p className="account-loyalty__balance-value">
            {stats.balance.toLocaleString("fr-FR")}
            <span> pts</span>
          </p>
          <p className="account-loyalty__balance-equiv">
            ≈ {stats.valueXof.toLocaleString("fr-FR")} FCFA de réduction possible
          </p>
          {loyalty?.earnRate ? (
            <p className="account-loyalty__earn-rate">
              <i className="fas fa-chart-line" aria-hidden /> Taux : {loyalty.earnRate}
            </p>
          ) : null}
        </div>
        <div className="account-loyalty__balance-actions">
          <Link href="/vehicules" className="account-overview__cta account-overview__cta--inline">
            Utiliser mes points
          </Link>
        </div>
      </section>

      <div className="account-overview__stats">
        <div className="account-stat tone-gold">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-arrow-trend-up" />
          </span>
          <span className="account-stat__value">{stats.earned.toLocaleString("fr-FR")}</span>
          <span className="account-stat__label">Points gagnés</span>
          <span className="account-stat__hint">Historique affiché</span>
        </div>
        <div className="account-stat tone-slate">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-arrow-trend-down" />
          </span>
          <span className="account-stat__value">{stats.spent.toLocaleString("fr-FR")}</span>
          <span className="account-stat__label">Points utilisés</span>
        </div>
        <div className="account-stat tone-violet">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-users" />
          </span>
          <span className="account-stat__value">{stats.referralTotal}</span>
          <span className="account-stat__label">Filleuls</span>
          <span className="account-stat__hint">
            {stats.referralCompleted} validé{stats.referralCompleted !== 1 ? "s" : ""}
          </span>
        </div>
        <div className="account-stat tone-info">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-hourglass-half" />
          </span>
          <span className="account-stat__value">{stats.referralPending}</span>
          <span className="account-stat__label">En attente</span>
          <span className="account-stat__hint">1ère location</span>
        </div>
      </div>

      {referral ? (
        <section className="account-loyalty__referral-card">
          <div className="account-loyalty__referral-head">
            <span className="account-loyalty__referral-icon" aria-hidden>
              <i className="fas fa-gift" />
            </span>
            <div>
              <h2 className="account-loyalty__referral-title">Parrainage</h2>
              <p className="account-loyalty__referral-desc">
                {referral.referrerBonus.toLocaleString("fr-FR")} pts pour vous ·{" "}
                {referral.welcomeBonus.toLocaleString("fr-FR")} pts de bienvenue pour votre filleul
              </p>
            </div>
          </div>
          <div className="account-loyalty__referral-share">
            <div className="account-loyalty__code-block">
              <span className="account-referral__label">Votre code</span>
              <code className="account-referral__code">{referral.code}</code>
              <button
                type="button"
                className="account-profiles__use-btn"
                onClick={() => void copyText(referral.code, "code")}
              >
                {copied === "code" ? "Copié !" : "Copier le code"}
              </button>
            </div>
            <div className="account-loyalty__link-block">
              <span className="account-referral__label">Lien d&apos;invitation</span>
              <p className="account-loyalty__link-preview">{referral.link}</p>
              <button
                type="button"
                className="account-overview__cta account-overview__cta--inline"
                onClick={() => void copyText(referral.link, "link")}
              >
                <i className="fas fa-link" aria-hidden />
                {copied === "link" ? "Lien copié !" : "Copier le lien"}
              </button>
            </div>
          </div>
          {referral.referrals.length > 0 ? (
            <ul className="account-loyalty__referrals-list">
              {referral.referrals.map((r) => (
                <li key={r.id}>
                  <div className="account-loyalty__referral-row">
                    <strong>{r.name}</strong>
                    <span>Inscrit le {formatLedgerDate(r.createdAt)}</span>
                  </div>
                  <span
                    className={`account-pill account-pill--${r.completed ? "success" : "warning"}`}
                  >
                    {r.completed ? "Bonus versé" : "En attente 1ère location"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="account-loyalty__referral-empty">
              Aucun filleul pour le moment — partagez votre lien pour commencer.
            </p>
          )}
        </section>
      ) : null}

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Historique des points</h2>
        </div>
        <nav className="account-reservations__filters account-reservations__filters--in-card">
          {LEDGER_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`account-reservations__filter${ledgerFilter === f.id ? " is-active" : ""}`}
              onClick={() => setLedgerFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </nav>
        {filteredLedger.length > 0 ? (
          <ul className="account-loyalty__ledger">
            {filteredLedger.map((e) => (
              <li key={e.id} className={e.delta >= 0 ? "is-earn" : "is-spend"}>
                <div className="account-loyalty__ledger-main">
                  <strong>{e.note ?? LEDGER_REASON_LABELS[e.reason] ?? e.reason}</strong>
                  <span>{formatLedgerDate(e.createdAt)}</span>
                </div>
                <div className="account-loyalty__ledger-right">
                  <span className="account-loyalty__ledger-delta">
                    {e.delta >= 0 ? "+" : ""}
                    {e.delta.toLocaleString("fr-FR")} pts
                  </span>
                  <span className="account-loyalty__ledger-balance">
                    Solde {e.balanceAfter.toLocaleString("fr-FR")}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="account-card__empty account-card__empty--rich">
            <p>
              {ledgerFilter === "all"
                ? "Aucun mouvement de points pour le moment."
                : "Aucun mouvement dans cette catégorie."}
            </p>
            <Link href="/recherche" className="account-overview__cta account-overview__cta--inline">
              Faire une réservation
            </Link>
          </div>
        )}
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Comment ça marche ?</h2>
        </div>
        <ul className="account-identity__requirements">
          {LOYALTY_BENEFITS.map((b) => (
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
          <h2 className="account-card__title">Liens utiles</h2>
        </div>
        <div className="account-quick">
          <Link href="/compte/reservations">
            Mes réservations
            <span>Voir les points gagnés</span>
          </Link>
          <Link href="/vehicules">
            Catalogue
            <span>Réserver un véhicule</span>
          </Link>
          <Link href="/compte">
            Vue d&apos;ensemble
            <span>Tableau de bord compte</span>
          </Link>
          <Link href="/support">
            Aide
            <span>Questions sur les points</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
