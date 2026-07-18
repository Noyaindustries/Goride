"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  ALERT_STATUS_LABELS,
  ALERT_TIPS,
  alertDatesLine,
  alertSearchHref,
  alertStats,
  alertStatusTone,
  alertSummaryLine,
  cancelAvailabilityAlert,
  checkAvailabilityAlerts,
  fetchAvailabilityAlerts,
  formatAlertDate,
  type AvailabilityAlertRow,
} from "@/lib/compte/alerts-client";
import { toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";

type AlertFilter = "all" | "active" | "notified" | "cancelled";

const FILTERS: { id: AlertFilter; label: string }[] = [
  { id: "all", label: "Toutes" },
  { id: "active", label: "Actives" },
  { id: "notified", label: "Notifiées" },
  { id: "cancelled", label: "Annulées" },
];

export function AccountSearchAlerts() {
  const { user, isLoaded } = useAuth();
  const [alerts, setAlerts] = useState<AvailabilityAlertRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<AlertFilter>("all");

  const load = useCallback(async () => {
    setLoading(true);
    setAlerts(await fetchAvailabilityAlerts());
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    if (!user) {
      setLoading(false);
      return;
    }
    void (async () => {
      await checkAvailabilityAlerts().catch(() => undefined);
      await load();
    })();
  }, [isLoaded, user, load]);

  const stats = useMemo(() => alertStats(alerts), [alerts]);

  const filtered = useMemo(() => {
    if (filter === "all") return alerts;
    return alerts.filter((a) => a.status === filter);
  }, [alerts, filter]);

  async function runCheck() {
    setChecking(true);
    const ok = await checkAvailabilityAlerts();
    if (ok) toastOnSuccess("Vérification des alertes effectuée.");
    else toast.error("Vérification impossible.");
    await load();
    setChecking(false);
  }

  async function cancelAlert(id: string) {
    if (!confirm("Annuler cette alerte ?")) return;
    setCancellingId(id);
    const ok = await cancelAvailabilityAlert(id);
    if (ok) {
      toastOnSuccess("Alerte annulée.");
      await load();
    } else {
      toast.error("Annulation impossible.");
    }
    setCancellingId(null);
  }

  if (!isLoaded || loading) {
    return (
      <div className="account-alerts">
        <div className="account-reservations__hero account-overview__hero--skeleton">
          <div className="gr-skeleton h-8 w-56" />
          <div className="gr-skeleton h-4 w-full max-w-md" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="gr-skeleton h-24 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <p className="text-sm text-zinc-600">
        <Link href="/sign-in?redirect=/compte/alertes" className="text-emerald-700 hover:underline">
          Connectez-vous
        </Link>{" "}
        pour gérer vos alertes de disponibilité.
      </p>
    );
  }

  return (
    <div className="account-alerts">
      <header className="account-reservations__hero">
        <div>
          <p className="account-reservations__eyebrow">Recherche</p>
          <h1 className="account-reservations__title">Alertes disponibilité</h1>
          <p className="account-reservations__sub">
            Soyez prévenu dès qu&apos;un véhicule correspond à vos critères (ville, dates, budget).
          </p>
        </div>
        <Link href="/recherche" className="account-overview__cta">
          <i className="fas fa-plus" aria-hidden /> Nouvelle alerte
        </Link>
      </header>

      <div className="account-overview__stats">
        <div className="account-stat tone-gold">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-bell" />
          </span>
          <span className="account-stat__value">{stats.total}</span>
          <span className="account-stat__label">Total</span>
        </div>
        <div className="account-stat tone-success">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-hourglass-half" />
          </span>
          <span className="account-stat__value">{stats.active}</span>
          <span className="account-stat__label">Actives</span>
        </div>
        <div className="account-stat tone-warning">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-check-double" />
          </span>
          <span className="account-stat__value">{stats.notified}</span>
          <span className="account-stat__label">Notifiées</span>
        </div>
        <div className="account-stat tone-slate">
          <span className="account-stat__icon" aria-hidden>
            <i className="fas fa-ban" />
          </span>
          <span className="account-stat__value">{stats.cancelled}</span>
          <span className="account-stat__label">Annulées</span>
        </div>
      </div>

      <div className="account-alerts__toolbar">
        <button
          type="button"
          className="account-overview__cta-secondary"
          disabled={checking}
          onClick={() => void runCheck()}
        >
          <i className={`fas ${checking ? "fa-spinner" : "fa-rotate"}`} aria-hidden />
          {checking ? "Vérification…" : "Vérifier maintenant"}
        </button>
        <Link href="/compte/securite" className="account-overview__cta-secondary">
          <i className="fas fa-bell" aria-hidden /> Notifications push
        </Link>
      </div>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Mes alertes</h2>
        </div>
        <nav className="account-reservations__filters account-reservations__filters--in-card">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`account-reservations__filter${filter === f.id ? " is-active" : ""}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </nav>

        {filtered.length === 0 ? (
          <div className="account-card__empty account-card__empty--rich">
            <p>
              {filter === "all"
                ? "Aucune alerte pour le moment."
                : "Aucune alerte dans cette catégorie."}
            </p>
            <Link href="/recherche" className="account-overview__cta account-overview__cta--inline">
              Créer une alerte depuis la recherche
            </Link>
          </div>
        ) : (
          <ul className="account-alerts__list">
            {filtered.map((a) => (
              <li key={a.id} className={`tone-${alertStatusTone(a.status)}`}>
                <div className="account-alerts__card-main">
                  <span className="account-alerts__card-icon" aria-hidden>
                    <i className="fas fa-bell" />
                  </span>
                  <div>
                    <strong>{alertSummaryLine(a)}</strong>
                    <p>{alertDatesLine(a)}</p>
                    <p className="account-alerts__card-meta">
                      Créée le {formatAlertDate(a.createdAt)}
                      {a.notifiedAt ? ` · Notifiée le ${formatAlertDate(a.notifiedAt)}` : ""}
                    </p>
                    {a.status === "notified" ? (
                      <Link href={alertSearchHref(a)} className="account-card__link">
                        Voir les véhicules disponibles →
                      </Link>
                    ) : a.status === "active" ? (
                      <Link href={alertSearchHref(a)} className="account-card__link">
                        Lancer cette recherche →
                      </Link>
                    ) : null}
                  </div>
                </div>
                <div className="account-alerts__card-actions">
                  <span className={`account-pill account-pill--${alertStatusTone(a.status)}`}>
                    {ALERT_STATUS_LABELS[a.status] ?? a.status}
                  </span>
                  {a.status === "active" ? (
                    <button
                      type="button"
                      className="account-profiles__use-btn account-security__danger-btn"
                      disabled={cancellingId === a.id}
                      onClick={() => void cancelAlert(a.id)}
                    >
                      {cancellingId === a.id ? "…" : "Annuler"}
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Comment ça marche ?</h2>
        </div>
        <ul className="account-identity__requirements">
          {ALERT_TIPS.map((t) => (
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
          <Link href="/recherche">
            Recherche
            <span>Créer une alerte</span>
          </Link>
          <Link href="/compte/reservations">
            Mes réservations
            <span>Historique locations</span>
          </Link>
          <Link href="/compte/securite">
            Sécurité
            <span>Alertes push</span>
          </Link>
          <Link href="/vehicules">
            Catalogue
            <span>Véhicules disponibles</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
