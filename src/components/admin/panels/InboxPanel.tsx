"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminKpiGrid } from "../AdminKpiGrid";
import { AdminPanelShell } from "../AdminPanelShell";
import { buildInboxKpis } from "../admin-kpis";
import type { AdminInboxPayload } from "@/lib/admin/inbox-data";
import { formatRelativeTime } from "@/lib/admin/format-ops";
import { notifyApiResponse } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";
import { periodLabel, type AdminPeriod } from "@/lib/admin-period";
import {
  buildInboxTimeline,
  filterInboxByPeriod,
  INBOX_TABS,
  type InboxTab,
} from "@/lib/admin/inbox-panel-data";
import { InboxPriorityQueue } from "./InboxPriorityQueue";
import { InboxTabContent } from "./InboxTabContent";

const POLL_MS = 30_000;

type InboxPanelProps = {
  active: boolean;
  period?: AdminPeriod;
  onAttentionChange?: (count: number) => void;
};

const TAB_STATUS_FILTERS: Record<InboxTab, { id: string; label: string }[]> = {
  contact: [
    { id: "all", label: "Tous" },
    { id: "new", label: "Nouveaux" },
    { id: "in_progress", label: "En cours" },
    { id: "closed", label: "Clos" },
  ],
  support: [
    { id: "all", label: "Tous" },
    { id: "attention", label: "À traiter" },
    { id: "open", label: "Ouverts" },
    { id: "human_requested", label: "Humain requis" },
    { id: "resolved", label: "Résolus" },
  ],
  gdpr: [
    { id: "all", label: "Tous" },
    { id: "pending", label: "En attente" },
    { id: "processing", label: "En traitement" },
    { id: "completed", label: "Terminés" },
    { id: "rejected", label: "Refusés" },
  ],
  alerts: [{ id: "all", label: "Actives" }],
};

export function InboxPanel({ active, period = "week", onAttentionChange }: InboxPanelProps) {
  const [data, setData] = useState<AdminInboxPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<InboxTab>("contact");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedThread, setExpandedThread] = useState<string | null>(null);
  const [threadMessages, setThreadMessages] = useState<
    { role: string; content: string; createdAt: string }[]
  >([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/inbox");
      if (!res.ok) throw new Error("Accès refusé");
      const payload = (await res.json()) as AdminInboxPayload;
      setData(payload);
      onAttentionChange?.(payload.counts.totalAttention);
    } catch {
      toast.error("Impossible de charger la boîte de réception.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [onAttentionChange]);

  useEffect(() => {
    if (active) void load();
  }, [active, load]);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => void load(), POLL_MS);
    return () => window.clearInterval(id);
  }, [active, load]);

  useEffect(() => {
    setStatusFilter(TAB_STATUS_FILTERS[tab][0]?.id ?? "all");
    setSearch("");
  }, [tab]);

  const scoped = useMemo(() => {
    if (!data) return null;
    return {
      ...data,
      contactLeads: filterInboxByPeriod(data.contactLeads, period, "createdAt"),
      supportThreads: filterInboxByPeriod(data.supportThreads, period, "updatedAt"),
      dataRequests: filterInboxByPeriod(data.dataRequests, period, "requestedAt"),
      availabilityAlerts: filterInboxByPeriod(data.availabilityAlerts, period, "createdAt"),
    };
  }, [data, period]);

  const kpis = useMemo(() => (data ? buildInboxKpis(data) : []), [data]);
  const timeline = useMemo(() => (data ? buildInboxTimeline(data) : []), [data]);

  async function loadThread(id: string) {
    if (expandedThread === id) {
      setExpandedThread(null);
      setThreadMessages([]);
      return;
    }
    const res = await fetch(`/api/admin/inbox/support/${id}`);
    if (!res.ok) {
      toast.error("Conversation introuvable.");
      return;
    }
    const json = (await res.json()) as {
      messages: { role: string; content: string; createdAt: string }[];
    };
    setExpandedThread(id);
    setThreadMessages(json.messages);
  }

  async function patchContact(id: string, status: string) {
    const res = await fetch(`/api/admin/inbox/contact/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (await notifyApiResponse(res, { successMessage: "Demande contact mise à jour." })) {
      void load();
    }
  }

  async function patchSupport(id: string, status: string) {
    const res = await fetch(`/api/admin/inbox/support/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (await notifyApiResponse(res, { successMessage: "Conversation mise à jour." })) {
      void load();
    }
  }

  async function patchGdpr(id: string, status: string) {
    const res = await fetch(`/api/admin/inbox/gdpr/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (await notifyApiResponse(res, { successMessage: "Demande RGPD mise à jour." })) {
      void load();
    }
  }

  function selectTab(next: InboxTab) {
    setTab(next);
    setExpandedThread(null);
    setThreadMessages([]);
  }

  const tabCounts = data
    ? {
        contact: data.counts.contactNew,
        support: data.counts.supportOpen,
        gdpr: data.counts.gdprPending,
        alerts: data.counts.alertsActive,
      }
    : null;

  const displayData = scoped ?? data;

  return (
    <AdminPanelShell
      active={active}
      id="panel-inbox"
      tag="Principal"
      icon="fa-inbox"
      title="Boîte de réception"
      subtitle={
        data
          ? `${data.counts.totalAttention} à traiter · ${periodLabel(period).toLowerCase()}`
          : "Contact, chat, RGPD et alertes — demandes clients"
      }
      actions={
        <button type="button" className="btn btn-outline" onClick={() => void load()} disabled={loading}>
          <i className="fas fa-rotate" aria-hidden /> Actualiser
        </button>
      }
    >
      {loading && !data ? <p className="card-sub">Chargement…</p> : null}

      {data ? (
        <>
          <div className="admin-welcome-banner admin-inbox-banner">
            <div className="admin-welcome-text">
              <h2>Demandes clients</h2>
              <p>
                Période : <strong>{periodLabel(period)}</strong>
                {scoped
                  ? ` · ${scoped.contactLeads.length} contact(s) · ${scoped.supportThreads.length} chat(s)`
                  : ""}
              </p>
              <span
                className={`admin-health-pill admin-health-pill--${
                  data.counts.totalAttention > 0 ? "warn" : "ok"
                }`}
              >
                {data.counts.totalAttention > 0
                  ? `${data.counts.totalAttention} action(s) requise(s)`
                  : "Boîte à jour"}
              </span>
            </div>
            <div className="admin-welcome-alerts">
              {data.counts.contactNew > 0 ? (
                <button type="button" className="admin-alert-pill warn" onClick={() => selectTab("contact")}>
                  {data.counts.contactNew} contact(s) nouveau(x)
                </button>
              ) : null}
              {data.counts.supportOpen > 0 ? (
                <button type="button" className="admin-alert-pill warn" onClick={() => selectTab("support")}>
                  {data.counts.supportOpen} chat(s) ouvert(s)
                </button>
              ) : null}
              {data.counts.gdprPending > 0 ? (
                <button type="button" className="admin-alert-pill danger" onClick={() => selectTab("gdpr")}>
                  {data.counts.gdprPending} RGPD en attente
                </button>
              ) : null}
            </div>
          </div>

          <AdminKpiGrid items={kpis} />

          <div className="admin-module-grid admin-inbox-modules">
            {INBOX_TABS.map((t) => {
              const count = tabCounts?.[t.id] ?? 0;
              const isActive = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`admin-module-card tone-${count > 0 && t.id !== "alerts" ? "warning" : "info"}${isActive ? " is-selected" : ""}`}
                  onClick={() => selectTab(t.id)}
                >
                  <span className="admin-module-glow" aria-hidden />
                  <div className="admin-module-head">
                    <span className="admin-module-icon" aria-hidden>
                      <i className={`fas ${t.icon}`} />
                    </span>
                    <span className="admin-module-value">{count}</span>
                  </div>
                  <div className="admin-module-label">{t.label}</div>
                  <div className="admin-module-hint">
                    {isActive ? "Onglet actif" : "Ouvrir"}
                  </div>
                </button>
              );
            })}
          </div>

          <InboxPriorityQueue data={data} onSelectTab={selectTab} />

          <div className="grid-2-1 admin-inbox-main">
            <div className="card card-elevated">
              <div className="admin-inbox-tabs">
                {INBOX_TABS.map((t) => {
                  const count = tabCounts?.[t.id] ?? 0;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`admin-inbox-tab${tab === t.id ? " active" : ""}`}
                      onClick={() => selectTab(t.id)}
                    >
                      <i className={`fas ${t.icon}`} aria-hidden />
                      {t.label}
                      {count > 0 ? <span className="admin-filter-chip-count">{count}</span> : null}
                    </button>
                  );
                })}
              </div>

              <div className="admin-bookings-toolbar admin-inbox-toolbar">
                <div className="admin-bookings-filters">
                  {TAB_STATUS_FILTERS[tab].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`admin-filter-chip${statusFilter === f.id ? " active" : ""}`}
                      onClick={() => setStatusFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <label className="admin-field admin-field--grow">
                  <span>Recherche</span>
                  <input
                    className="admin-select"
                    placeholder="Nom, email, message…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
              </div>

              {displayData ? (
                <InboxTabContent
                  tab={tab}
                  data={displayData}
                  search={search}
                  statusFilter={statusFilter}
                  expandedThread={expandedThread}
                  threadMessages={threadMessages}
                  onLoadThread={(id) => void loadThread(id)}
                  onPatchContact={(id, s) => void patchContact(id, s)}
                  onPatchSupport={(id, s) => void patchSupport(id, s)}
                  onPatchGdpr={(id, s) => void patchGdpr(id, s)}
                />
              ) : null}
            </div>

            <div className="card card-elevated admin-inbox-timeline-card">
              <div className="card-header">
                <div>
                  <span className="card-title">Activité récente</span>
                  <span className="card-sub">Toutes sources confondues</span>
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
                      onClick={() => selectTab(item.tab)}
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
        </>
      ) : null}

      <p className="card-sub admin-inbox-footnote">
        Les réservations et paiements restent dans Réservations et Finances. Cette boîte regroupe les
        formulaires et demandes hors parcours de location.
      </p>
    </AdminPanelShell>
  );
}

