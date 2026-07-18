"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { UserAvatar } from "@/components/user/UserAvatar";
import type { UserDashboardData } from "@/lib/compte/user-dashboard";

type DashboardResponse = {
  user: { id: string; name: string; email: string; role: string };
  dashboard: UserDashboardData;
};

const IDENTITY_LABELS: Record<string, string> = {
  verifie: "Vérifiée",
  en_cours: "En cours",
  rejete: "Refusée",
  non_verifie: "Non vérifiée",
};

function BookingSpotlight({
  card,
  variant,
}: {
  card: NonNullable<UserDashboardData["activeRental"]>;
  variant: "active" | "next";
}) {
  return (
    <Link href={card.href} className={`account-spotlight account-spotlight--${variant}`}>
      <div className="account-spotlight__head">
        <span className="account-spotlight__badge">
          {variant === "active" ? (
            <>
              <i className="fas fa-circle" aria-hidden /> Location en cours
            </>
          ) : (
            <>
              <i className="fas fa-calendar-day" aria-hidden /> Prochain trajet
            </>
          )}
        </span>
        <span className={`account-pill account-pill--${card.status}`}>{card.statusLabel}</span>
      </div>
      <p className="account-spotlight__title">{card.label}</p>
      <p className="account-spotlight__meta">
        {card.meta} · {card.dateRange}
      </p>
      {card.priceLabel ? <p className="account-spotlight__price">{card.priceLabel}</p> : null}
      <span className="account-spotlight__cta">
        {variant === "active" ? "Gérer ma location" : "Voir la réservation"}
        <i className="fas fa-arrow-right" aria-hidden />
      </span>
    </Link>
  );
}

export function AccountOverview() {
  const { user, isLoaded } = useAuth();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void fetch("/api/compte/dashboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: DashboardResponse | null) => setData(json))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [user]);

  if (!isLoaded || loading) {
    return (
      <div className="account-overview">
        <div className="account-overview__hero account-overview__hero--skeleton">
          <div className="gr-skeleton h-14 w-14 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="gr-skeleton h-6 w-48" />
            <div className="gr-skeleton h-4 w-64" />
          </div>
        </div>
        <div className="account-overview__stats">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="gr-skeleton h-28 rounded-2xl" />
          ))}
        </div>
        <div className="gr-skeleton h-40 rounded-2xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <p className="account-guest">
        <Link href="/sign-in">Connectez-vous</Link> pour accéder à votre espace client.
      </p>
    );
  }

  const dash = data?.dashboard;
  const stats = dash?.stats;
  const displayName = data?.user.name ?? user.name;
  const displayEmail = data?.user.email ?? user.email;

  const statCards = [
    {
      id: "active",
      label: "En cours",
      value: stats?.active ?? 0,
      hint: "Location active",
      icon: "fa-key",
      tone: "success" as const,
      href: "/compte/reservations?filter=active",
    },
    {
      id: "upcoming",
      label: "À venir",
      value: stats?.upcoming ?? 0,
      hint: "Prochaines dates",
      icon: "fa-calendar-days",
      tone: "info" as const,
      href: "/compte/reservations?filter=upcoming",
    },
    {
      id: "pending",
      label: "À finaliser",
      value: stats?.pendingPayment ?? 0,
      hint: "Paiement / validation",
      icon: "fa-clock",
      tone: "warning" as const,
      href: "/compte/reservations?filter=attention",
    },
    {
      id: "total",
      label: "Total",
      value: stats?.total ?? 0,
      hint: `${stats?.completed ?? 0} terminée(s)`,
      icon: "fa-car-side",
      tone: "gold" as const,
      href: "/compte/reservations",
    },
  ];

  return (
    <div className="account-overview">
      <header className="account-overview__hero">
        <div className="account-overview__hero-user">
          <UserAvatar name={displayName} seed={user.id} size="lg" />
          <div className="account-overview__hero-text">
            <p className="account-overview__eyebrow">Vue d&apos;ensemble</p>
            <h1 className="account-overview__heading">Bonjour, {displayName.split(" ")[0]}</h1>
            <p className="account-overview__sub">{displayEmail}</p>
            <div className="account-overview__chips">
              <span className="account-chip">{dash?.profileTypeLabel ?? "Personnel"}</span>
              {dash?.loyaltyPoints != null ? (
                <span className="account-chip account-chip--gold">
                  <i className="fas fa-gift" aria-hidden />
                  {dash.loyaltyPoints.toLocaleString("fr-FR")} pts
                </span>
              ) : null}
              {(dash?.alertsCount ?? 0) > 0 ? (
                <Link href="/compte/alertes" className="account-chip account-chip--info">
                  <i className="fas fa-bell" aria-hidden />
                  {dash?.alertsCount} alerte{(dash?.alertsCount ?? 0) > 1 ? "s" : ""}
                </Link>
              ) : null}
            </div>
          </div>
        </div>
        <div className="account-overview__hero-actions">
          <Link href="/recherche" className="account-overview__cta">
            <i className="fas fa-search" aria-hidden /> Réserver
          </Link>
          <Link href="/compte/fidelite" className="account-overview__cta-secondary">
            Fidélité
          </Link>
        </div>
      </header>

      {dash?.actionItems.length ? (
        <section className="account-actions" aria-label="Actions recommandées">
          {dash.actionItems.map((item) => (
            <div key={item.id} className={`account-action tone-${item.tone}`}>
              <div className="account-action__body">
                <p className="account-action__title">{item.title}</p>
                <p className="account-action__desc">{item.description}</p>
              </div>
              <Link href={item.href} className="account-action__btn">
                {item.cta}
              </Link>
            </div>
          ))}
        </section>
      ) : null}

      {(dash?.activeRental || dash?.nextTrip) && (
        <section className="account-spotlights">
          {dash.activeRental ? (
            <BookingSpotlight card={dash.activeRental} variant="active" />
          ) : null}
          {dash.nextTrip ? <BookingSpotlight card={dash.nextTrip} variant="next" /> : null}
        </section>
      )}

      <div className="account-overview__stats">
        {statCards.map((card) => (
          <Link key={card.id} href={card.href} className={`account-stat tone-${card.tone}`}>
            <span className="account-stat__icon" aria-hidden>
              <i className={`fas ${card.icon}`} />
            </span>
            <span className="account-stat__value">{card.value}</span>
            <span className="account-stat__label">{card.label}</span>
            <span className="account-stat__hint">{card.hint}</span>
          </Link>
        ))}
      </div>

      <div className="account-overview__grid">
        <section className="account-card">
          <div className="account-card__head">
            <h2 className="account-card__title">Activité récente</h2>
            <Link href="/compte/reservations" className="account-card__link">
              Toutes mes réservations
            </Link>
          </div>
          {dash?.recentBookings.length ? (
            <ul className="account-card__list">
              {dash.recentBookings.map((b) => (
                <li key={b.id}>
                  <Link href={b.href} className="account-card__row">
                    <div className="account-card__row-main">
                      <strong>{b.label}</strong>
                      <span>{b.meta}</span>
                    </div>
                    <span className={`account-pill account-pill--${b.status}`}>{b.statusLabel}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="account-card__empty account-card__empty--rich">
              <p>Aucune réservation pour le moment.</p>
              <Link href="/vehicules" className="account-overview__cta account-overview__cta--inline">
                Explorer le catalogue
              </Link>
            </div>
          )}
        </section>

        <div className="account-overview__aside-col">
          <section className="account-card account-card--progress">
            <div className="account-card__head">
              <h2 className="account-card__title">Profil complété</h2>
              <span className="account-progress__pct">{dash?.profileCompletion ?? 0}%</span>
            </div>
            <div className="account-progress">
              <div
                className="account-progress__bar"
                style={{ width: `${dash?.profileCompletion ?? 0}%` }}
                role="progressbar"
                aria-valuenow={dash?.profileCompletion ?? 0}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
            <ul className="account-progress__checks">
              {dash?.profileChecks.map((check) => (
                <li key={check.id}>
                  <Link href={check.href} className={check.done ? "is-done" : ""}>
                    <i
                      className={`fas ${check.done ? "fa-circle-check" : "fa-circle"}`}
                      aria-hidden
                    />
                    {check.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="account-card">
            <div className="account-card__head">
              <h2 className="account-card__title">Mon profil</h2>
            </div>
            <div className="account-identity">
              <dl>
                <dt>Identité</dt>
                <dd>{IDENTITY_LABELS[dash?.identityStatus ?? "non_verifie"] ?? "—"}</dd>
                <dt>2FA</dt>
                <dd>{dash?.twoFactorEnabled ? "Activée" : "Non activée"}</dd>
                <dt>Téléphone</dt>
                <dd>{dash?.phoneVerified ? "Vérifié" : "Non vérifié"}</dd>
              </dl>
            </div>
            {dash?.referralCode ? (
              <div className="account-referral">
                <p className="account-referral__label">Code parrainage</p>
                <code className="account-referral__code">{dash.referralCode}</code>
              </div>
            ) : null}
          </section>

          <section className="account-card">
            <div className="account-card__head">
              <h2 className="account-card__title">Raccourcis</h2>
            </div>
            <div className="account-quick">
              <Link href="/compte/identite">
                Identité (KYC)
                <span>Permis &amp; pièces</span>
              </Link>
              <Link href="/compte/securite">
                Sécurité
                <span>2FA, sessions</span>
              </Link>
              <Link href="/compte/fidelite">
                Fidélité
                <span>Points &amp; parrainage</span>
              </Link>
              <Link href="/compte/confidentialite">
                Confidentialité
                <span>RGPD &amp; export</span>
              </Link>
              <Link href="/carte">
                Carte flotte
                <span>Véhicules en direct</span>
              </Link>
              <Link href="/support">
                Aide
                <span>FAQ &amp; chat</span>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
