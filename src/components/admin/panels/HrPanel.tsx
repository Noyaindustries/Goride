"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminPanelShell } from "../AdminPanelShell";
import { AdminKpiGrid } from "../AdminKpiGrid";
import { buildHrKpis } from "../admin-kpis";
import type { AdminHrPayload } from "@/lib/admin/hr-data";
import { formatRelativeTime } from "@/lib/admin/format-ops";
import { periodLabel, type AdminPeriod } from "@/lib/admin-period";
import {
  buildHrTimeline,
  CHAUFFEUR_STATUS_LABELS,
  filterChauffeurs,
  filterMissions,
  filterMissionsByPeriod,
  filterPending,
  HR_TABS,
  MISSION_STATUS_LABELS,
  missionStatusBadge,
  type HrTab,
} from "@/lib/admin/hr-panel-data";
import { formatDateTime } from "@/lib/format";
import { HrCharts } from "./HrCharts";
import { HrPendingTable } from "./HrPendingTable";
import { AddChauffeurFloatModal } from "./AddChauffeurFloatModal";

const POLL_MS = 30_000;

const CHAUFFEUR_FILTERS = [
  { id: "all", label: "Tous" },
  { id: "available", label: "Disponibles" },
  { id: "busy", label: "Occupés" },
  { id: "break", label: "Pause" },
  { id: "offline", label: "Hors ligne" },
] as const;

const MISSION_FILTERS = [
  { id: "all", label: "Toutes" },
  { id: "assigned", label: "Assignées" },
  { id: "en_route", label: "En route" },
  { id: "en_service", label: "En service" },
  { id: "terminee", label: "Terminées" },
  { id: "annulee", label: "Annulées" },
] as const;

type HrPanelProps = {
  active: boolean;
  period?: AdminPeriod;
  onPendingCountChange?: (count: number) => void;
};

export function HrPanel({ active, period = "week", onPendingCountChange }: HrPanelProps) {
  const [data, setData] = useState<AdminHrPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chauffeurModalOpen, setChauffeurModalOpen] = useState(false);
  const [tab, setTab] = useState<HrTab>("pending");
  const [search, setSearch] = useState("");

  const [chauffeurFilter, setChauffeurFilter] = useState("all");
  const [missionFilter, setMissionFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/hr");
      if (!res.ok) throw new Error("Impossible de charger les données RH");
      const json = (await res.json()) as AdminHrPayload;
      setData(json);
      onPendingCountChange?.(json.counts.pendingAssignments);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }, [onPendingCountChange]);

  useEffect(() => {
    if (!active) return;
    void load();
  }, [active, load]);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => void load(), POLL_MS);
    return () => window.clearInterval(id);
  }, [active, load]);

  useEffect(() => {
    setSearch("");
  }, [tab]);

  const kpis = useMemo(() => (data ? buildHrKpis(data) : []), [data]);
  const timeline = useMemo(() => (data ? buildHrTimeline(data) : []), [data]);

  const periodMissions = useMemo(
    () => (data ? filterMissionsByPeriod(data.missions, period) : []),
    [data, period],
  );

  const pendingFiltered = useMemo(
    () => (data ? filterPending(data.pendingAssignments, search) : []),
    [data, search],
  );

  const chauffeursFiltered = useMemo(
    () => (data ? filterChauffeurs(data.chauffeurs, search, chauffeurFilter) : []),
    [data, search, chauffeurFilter],
  );

  const missionsFiltered = useMemo(
    () => filterMissions(periodMissions, search, missionFilter),
    [periodMissions, search, missionFilter],
  );

  const tabCounts = data
    ? {
        pending: data.counts.pendingAssignments,
        chauffeurs: data.counts.chauffeursTotal,
        missions: data.counts.activeMissions,
      }
    : null;

  return (
    <AdminPanelShell
      active={active}
      id="panel-hr"
      tag="Ressources humaines"
      icon="fa-user-tie"
      title="RH · Chauffeurs"
      subtitle={
        data
          ? `${data.counts.pendingAssignments} à assigner · ${periodLabel(period).toLowerCase()}`
          : "Chauffeurs GoRide, assignation des courses et suivi des missions"
      }
      actions={
        <>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setChauffeurModalOpen(true)}
          >
            <i className="fas fa-user-plus" aria-hidden /> Ajouter un chauffeur
          </button>
          <button type="button" className="btn btn-outline" onClick={() => void load()} disabled={loading}>
            <i className="fas fa-rotate" aria-hidden /> Actualiser
          </button>
        </>
      }
    >
      <AddChauffeurFloatModal
        open={chauffeurModalOpen}
        onClose={() => setChauffeurModalOpen(false)}
        onCreated={() => void load()}
      />

      {error ? <p className="admin-error">{error}</p> : null}
      {loading && !data ? <p className="card-sub">Chargement…</p> : null}

      {data ? (
        <>
          <HrCharts active={active} data={data} period={period} />

          <div className="admin-welcome-banner admin-hr-banner">
            <div className="admin-welcome-text">
              <h2>Chauffeurs GoRide</h2>
              <p>
                Période : <strong>{periodLabel(period)}</strong>
                {` · ${data.counts.chauffeursTotal} chauffeur(s) · ${periodMissions.length} mission(s) sur la période`}
              </p>
              <span
                className={`admin-health-pill admin-health-pill--${
                  data.counts.pendingAssignments > 0 ? "warn" : "ok"
                }`}
              >
                {data.counts.pendingAssignments > 0
                  ? `${data.counts.pendingAssignments} assignation(s) en attente`
                  : "Assignations à jour"}
              </span>
            </div>
            <div className="admin-welcome-alerts">
              {data.counts.pendingAssignments > 0 ? (
                <button type="button" className="admin-alert-pill warn" onClick={() => setTab("pending")}>
                  {data.counts.pendingAssignments} course(s) sans chauffeur
                </button>
              ) : null}
              {data.counts.activeMissions > 0 ? (
                <button type="button" className="admin-alert-pill" style={{ borderColor: "rgba(37,99,235,0.3)", color: "var(--info)" }} onClick={() => setTab("missions")}>
                  {data.counts.activeMissions} mission(s) active(s)
                </button>
              ) : null}
              {data.chauffeurs.filter((c) => c.onlineStatus === "available").length > 0 ? (
                <span className="admin-alert-pill ok">
                  {data.chauffeurs.filter((c) => c.onlineStatus === "available").length} disponible(s)
                </span>
              ) : null}
            </div>
          </div>

          <AdminKpiGrid items={kpis} />

          <div className="admin-module-grid admin-hr-modules">
            {HR_TABS.map((t) => {
              const count = tabCounts?.[t.id] ?? 0;
              const isActive = tab === t.id;
              const tone =
                t.id === "pending" && count > 0
                  ? "warning"
                  : t.id === "missions" && count > 0
                    ? "info"
                    : "gold";
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`admin-module-card tone-${tone}${isActive ? " is-selected" : ""}`}
                  onClick={() => setTab(t.id)}
                >
                  <span className="admin-module-glow" aria-hidden />
                  <div className="admin-module-head">
                    <span className="admin-module-icon" aria-hidden>
                      <i className={`fas ${t.icon}`} />
                    </span>
                    <span className="admin-module-value">{count}</span>
                  </div>
                  <div className="admin-module-label">{t.label}</div>
                  <div className="admin-module-hint">{isActive ? "Onglet actif" : "Ouvrir"}</div>
                </button>
              );
            })}
          </div>

          <div className="grid-2-1 admin-hr-main">
            <div className="card card-elevated">
              <div className="admin-inbox-tabs">
                {HR_TABS.map((t) => {
                  const count = tabCounts?.[t.id] ?? 0;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`admin-inbox-tab${tab === t.id ? " active" : ""}`}
                      onClick={() => setTab(t.id)}
                    >
                      <i className={`fas ${t.icon}`} aria-hidden />
                      {t.label}
                      {count > 0 && t.id !== "chauffeurs" ? (
                        <span className="admin-filter-chip-count">{count}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="admin-bookings-toolbar admin-inbox-toolbar">
                {tab === "chauffeurs" ? (
                  <div className="admin-bookings-filters">
                    {CHAUFFEUR_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`admin-filter-chip${chauffeurFilter === f.id ? " active" : ""}`}
                        onClick={() => setChauffeurFilter(f.id)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                ) : null}
                {tab === "missions" ? (
                  <div className="admin-bookings-filters">
                    {MISSION_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`admin-filter-chip${missionFilter === f.id ? " active" : ""}`}
                        onClick={() => setMissionFilter(f.id)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                ) : null}
                <label className="admin-field admin-field--grow">
                  <span>Recherche</span>
                  <input
                    className="admin-select"
                    placeholder={
                      tab === "chauffeurs"
                        ? "Nom, email, zone, langue…"
                        : tab === "missions"
                          ? "Chauffeur, client, trajet…"
                          : "Client, véhicule, agence…"
                    }
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
              </div>

              {tab === "pending" ? (
                <section className="admin-hr-section-inner">
                  <p className="card-sub admin-hr-section-desc">
                    Réservations avec option « chauffeur GoRide » sans affectation. GoRide assigne
                    les chauffeurs depuis cet espace.
                  </p>
                  <HrPendingTable
                    rows={pendingFiltered}
                    chauffeurs={data.chauffeurs}
                    onAssigned={() => void load()}
                  />
                </section>
              ) : null}

              {tab === "chauffeurs" ? (
                <section className="admin-hr-section-inner">
                  {chauffeursFiltered.length === 0 ? (
                    <p className="card-sub admin-bookings-empty">
                      Aucun chauffeur ne correspond aux critères.
                    </p>
                  ) : (
                    <div className="admin-hr-chauffeur-grid">
                      {chauffeursFiltered.map((c) => (
                        <article key={c.id} className="admin-hr-chauffeur-card">
                          <div className="admin-hr-chauffeur-card__top">
                            {c.photoUrl ? (
                              <img src={c.photoUrl} alt="" className="admin-hr-chauffeur-card__avatar" />
                            ) : (
                              <span className="admin-hr-chauffeur-card__avatar admin-hr-chauffeur-card__avatar--empty">
                                <i className="fas fa-user-tie" aria-hidden />
                              </span>
                            )}
                            <div className="admin-hr-chauffeur-card__head">
                              <strong>{c.name}</strong>
                              <span className={`admin-hr-status admin-hr-status--${c.onlineStatus}`}>
                                {CHAUFFEUR_STATUS_LABELS[c.onlineStatus] ?? c.onlineStatus}
                              </span>
                            </div>
                          </div>
                          <p className="admin-table-sub">{c.email}</p>
                          <ul className="admin-hr-chauffeur-meta">
                            <li>
                              <i className="fas fa-star" aria-hidden /> {c.rating.toFixed(1)} ·{" "}
                              {c.totalMissions} missions
                            </li>
                            <li>
                              <i className="fas fa-route" aria-hidden /> {c.activeMissions} en cours
                            </li>
                            {c.languages.length > 0 ? (
                              <li>
                                <i className="fas fa-language" aria-hidden /> {c.languages.join(", ")}
                              </li>
                            ) : null}
                            {c.serviceZones.length > 0 ? (
                              <li>
                                <i className="fas fa-map-marker-alt" aria-hidden />{" "}
                                {c.serviceZones.join(", ")}
                              </li>
                            ) : null}
                            {c.attachmentCount > 0 ? (
                              <li>
                                <i className="fas fa-paperclip" aria-hidden /> {c.attachmentCount}{" "}
                                pièce{c.attachmentCount > 1 ? "s" : ""}
                              </li>
                            ) : null}
                          </ul>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              ) : null}

              {tab === "missions" ? (
                <section className="admin-hr-section-inner">
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Chauffeur</th>
                          <th>Client</th>
                          <th>Véhicule</th>
                          <th>Créneau</th>
                          <th>Trajet</th>
                          <th>Statut</th>
                        </tr>
                      </thead>
                      <tbody>
                        {missionsFiltered.length === 0 ? (
                          <tr>
                            <td colSpan={6}>Aucune mission sur la période</td>
                          </tr>
                        ) : (
                          missionsFiltered.map((m) => (
                            <tr key={m.id}>
                              <td className="bold">{m.chauffeurName}</td>
                              <td>{m.clientName}</td>
                              <td>{m.vehicleLabel}</td>
                              <td>
                                {formatDateTime(m.scheduledStart)}
                                <span className="admin-table-sub">
                                  → {formatDateTime(m.scheduledEnd)}
                                </span>
                              </td>
                              <td className="admin-table-sub">
                                {m.pickupLabel ?? "—"} → {m.destinationLabel ?? "—"}
                              </td>
                              <td>
                                <span className={`badge ${missionStatusBadge(m.status)}`}>
                                  {MISSION_STATUS_LABELS[m.status] ?? m.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : null}
            </div>

            <div className="admin-hr-side">
              <div className="card card-elevated">
                <div className="card-header">
                  <div>
                    <span className="card-title">Disponibilité équipe</span>
                    <span className="card-sub">Par statut en ligne</span>
                  </div>
                </div>
                <div className="chart-wrap chart-wrap--compact">
                  <canvas id="chartHrTeam" />
                </div>
              </div>

              <div className="card card-elevated">
                <div className="card-header">
                  <div>
                    <span className="card-title">Missions ({periodLabel(period)})</span>
                    <span className="card-sub">Répartition des statuts</span>
                  </div>
                </div>
                <div className="chart-wrap chart-wrap--compact">
                  <canvas id="chartHrMissions" />
                </div>
              </div>

              <div className="card card-elevated admin-inbox-timeline-card">
                <div className="card-header">
                  <div>
                    <span className="card-title">Activité récente</span>
                    <span className="card-sub">Assignations & missions</span>
                  </div>
                  <span className="admin-live-dot" title="Actualisation auto" />
                </div>
                <div className="timeline timeline-rich">
                  {!timeline.length ? (
                    <p className="card-sub admin-bookings-empty">Aucune activité</p>
                  ) : (
                    timeline.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`admin-inbox-timeline-item${item.urgent ? " is-urgent" : ""}`}
                        onClick={() => setTab(item.tab)}
                      >
                        <span className={`tl-dot ${item.urgent ? "warn" : "done"}`} />
                        <span className="tl-content">
                          <span className="tl-title">{item.title}</span>
                          <span className="tl-desc">{item.description}</span>
                          <span className="tl-time">{formatRelativeTime(item.at)}</span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </AdminPanelShell>
  );
}
