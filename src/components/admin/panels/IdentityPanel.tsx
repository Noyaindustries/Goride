"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AdminKpiGrid } from "../AdminKpiGrid";
import { AdminPanelShell } from "../AdminPanelShell";
import { buildIdentityKpis } from "../admin-kpis";
import { formatDate } from "@/lib/format";
import { notifyApiResponse } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";
import {
  countIdentityFilters,
  exportIdentityCsv,
  filterIdentityList,
  formatScorePercent,
  getLowScorePending,
  getPendingIdentity,
  getRecentRejected,
  getRecentVerified,
  IDENTITY_DOC_FILTERS,
  IDENTITY_STATUS_FILTERS,
  identityStatusBadgeClass,
  documentTypeLabel,
  statusLabel,
  type AdminIdentityRow,
  type IdentityDocFilter,
  type IdentityQuickFilter,
  type IdentitySortKey,
  type IdentityStatusFilter,
} from "@/lib/admin/identity-panel-data";
import { IdentityCharts } from "./IdentityCharts";
import { IdentityHighlights } from "./IdentityHighlights";
import { IdentityReviewFloatModal } from "./IdentityReviewFloatModal";

const POLL_MS = 30_000;

type IdentityPanelProps = {
  active: boolean;
};

export function IdentityPanel({ active }: IdentityPanelProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<AdminIdentityRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<IdentityStatusFilter>("all");
  const [docFilter, setDocFilter] = useState<IdentityDocFilter>("all");
  const [quickFilter, setQuickFilter] = useState<IdentityQuickFilter>("all");
  const [sort, setSort] = useState<IdentitySortKey>("submittedAt");
  const [sortDesc, setSortDesc] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/identity");
      if (res.ok) setRows((await res.json()) as AdminIdentityRow[]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    void load();
    const id = window.setInterval(() => void load(), POLL_MS);
    return () => window.clearInterval(id);
  }, [active, load]);

  const counts = useMemo(() => countIdentityFilters(rows), [rows]);
  const kpis = useMemo(() => buildIdentityKpis(rows), [rows]);
  const pending = useMemo(() => getPendingIdentity(rows), [rows]);
  const lowScore = useMemo(() => getLowScorePending(rows), [rows]);
  const recentVerified = useMemo(() => getRecentVerified(rows), [rows]);
  const recentRejected = useMemo(() => getRecentRejected(rows), [rows]);

  const filtered = useMemo(
    () =>
      filterIdentityList(rows, {
        search,
        statusFilter,
        docFilter,
        quickFilter,
        sort,
        sortDesc,
      }),
    [rows, search, statusFilter, docFilter, quickFilter, sort, sortDesc],
  );

  const reviewRow = useMemo(
    () => (reviewId ? rows.find((r) => r.id === reviewId) ?? null : null),
    [rows, reviewId],
  );

  const healthWarn = counts.pending > 0 || counts.low_score > 0;

  function scrollToList() {
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function applyQuickFilter(next: IdentityQuickFilter) {
    setQuickFilter(next);
    if (next === "pending") setStatusFilter("en_cours");
    if (next === "verified") setStatusFilter("verifie");
    if (next === "rejected") setStatusFilter("rejete");
    scrollToList();
  }

  function openDossier(id: string) {
    setReviewId(id);
    setReviewOpen(true);
    setHighlightId(id);
    scrollToList();
    window.setTimeout(() => setHighlightId(null), 4000);
  }

  function openNextPending() {
    const next = pending[0] ?? rows.find((r) => r.status === "en_cours");
    if (next) openDossier(next.id);
    else toast.info("Aucun dossier en revue.");
  }

  async function review(decision: "approve" | "reject", rejectionReason?: string) {
    if (!reviewId) return;
    setReviewSaving(true);
    const res = await fetch(`/api/admin/identity/${reviewId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, rejectionReason }),
    });
    setReviewSaving(false);
    if (
      await notifyApiResponse(res, {
        successMessage: decision === "approve" ? "Identité validée." : "Dossier refusé.",
      })
    ) {
      setReviewOpen(false);
      setReviewId(null);
      await load();
    }
  }

  return (
    <AdminPanelShell
      active={active}
      id="panel-identity"
      tag="KYC"
      icon="fa-id-card"
      title="Vérifications d'identité"
      subtitle={`${filtered.length} dossier(s) · ${counts.pending} en revue · ${counts.verified} validé(s)`}
      actions={
        <>
          <button type="button" className="btn btn-outline" onClick={() => void load()} disabled={loading}>
            <i className="fas fa-rotate" aria-hidden /> Actualiser
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => exportIdentityCsv(filtered)}
            disabled={filtered.length === 0}
          >
            Exporter CSV
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={openNextPending}
            disabled={counts.pending === 0}
          >
            <i className="fas fa-user-check" aria-hidden /> Traiter le prochain
          </button>
        </>
      }
    >
      <IdentityCharts active={active} rows={rows} />

      <div className="admin-welcome-banner admin-identity-banner">
        <div className="admin-welcome-text">
          <h2>KYC & conformité</h2>
          <p>
            <strong>{counts.pending}</strong> dossier(s) en revue ·{" "}
            <strong>{counts.low_score}</strong> score(s) faible(s) · OCR / biométrie
          </p>
          <span className={`admin-health-pill admin-health-pill--${healthWarn ? "warn" : "ok"}`}>
            {healthWarn ? "Revue manuelle requise" : "File KYC sous contrôle"}
          </span>
        </div>
        <div className="admin-welcome-alerts">
          {counts.pending > 0 ? (
            <button type="button" className="admin-alert-pill warn" onClick={() => applyQuickFilter("pending")}>
              {counts.pending} en revue
            </button>
          ) : (
            <span className="admin-alert-pill ok">File vide</span>
          )}
          {counts.low_score > 0 ? (
            <button type="button" className="admin-alert-pill danger" onClick={() => applyQuickFilter("low_score")}>
              {counts.low_score} score faible
            </button>
          ) : null}
          {counts.week > 0 ? (
            <span className="admin-alert-pill">{counts.week} soumission(s) / 7j</span>
          ) : null}
        </div>
      </div>

      <AdminKpiGrid items={kpis} />

      <div className="admin-module-grid admin-identity-modules">
        {(
          [
            { id: "all" as const, label: "Tous dossiers", value: counts.all, hint: "Historique KYC", tone: "gold", icon: "fa-folder-open" },
            { id: "pending" as const, label: "En revue", value: counts.pending, hint: "Action admin", tone: "warning", icon: "fa-hourglass-half" },
            { id: "verified" as const, label: "Validés", value: counts.verified, hint: "Identité OK", tone: "success", icon: "fa-circle-check" },
            { id: "rejected" as const, label: "Refusés", value: counts.rejected, hint: "Motifs archivés", tone: "danger", icon: "fa-ban" },
            { id: "low_score" as const, label: "Score faible", value: counts.low_score, hint: "< 65 % confiance", tone: "danger", icon: "fa-chart-line" },
            { id: "week" as const, label: "7 derniers jours", value: counts.week, hint: "Soumissions récentes", tone: "info", icon: "fa-calendar-week" },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            className={`admin-module-card tone-${m.tone}${quickFilter === m.id ? " is-selected" : ""}`}
            onClick={() => applyQuickFilter(m.id)}
          >
            <span className={`admin-module-icon tone-${m.tone}`}>
              <i className={`fas ${m.icon}`} aria-hidden />
            </span>
            <span className="admin-module-value">{m.value}</span>
            <span className="admin-module-label">{m.label}</span>
            <span className="admin-module-hint">{m.hint}</span>
          </button>
        ))}
      </div>

      <IdentityHighlights
        pending={pending}
        lowScore={lowScore}
        recentVerified={recentVerified}
        recentRejected={recentRejected}
        onOpenDossier={openDossier}
      />

      <div className="admin-identity-charts">
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Statut des dossiers</span>
              <span className="card-sub">Répartition globale</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartIdentityStatus" />
          </div>
        </div>
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Type de document</span>
              <span className="card-sub">Permis · CNI · passeport</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartIdentityDoc" />
          </div>
        </div>
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Soumissions (14j)</span>
              <span className="card-sub">Volume quotidien</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartIdentityTrend" />
          </div>
        </div>
      </div>

      <div className="card card-elevated" ref={listRef} id="identity-kyc-list">
        <div className="card-header">
          <div>
            <span className="card-title">Dossiers KYC</span>
            <span className="card-sub">{filtered.length} résultat(s) sur {rows.length}</span>
          </div>
        </div>

        <div className="admin-bookings-toolbar">
          <div className="admin-bookings-search">
            <i className="fas fa-search" aria-hidden />
            <input
              type="search"
              className="admin-select"
              placeholder="Nom, email, document…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Rechercher un dossier"
            />
          </div>
          <div className="admin-bookings-filters">
            {IDENTITY_STATUS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`admin-filter-chip${statusFilter === f.id ? " active" : ""}`}
                onClick={() => {
                  setStatusFilter(f.id);
                  setQuickFilter("all");
                }}
              >
                {f.label}
                {f.id !== "all" ? ` (${counts[f.id]})` : ""}
              </button>
            ))}
          </div>
        </div>

        <div className="admin-bookings-filters admin-bookings-filters--secondary">
          {IDENTITY_DOC_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`admin-filter-chip admin-filter-chip--muted${docFilter === f.id ? " active" : ""}`}
              onClick={() => setDocFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="admin-bookings-sort">
          <span className="admin-bookings-sort__label">Trier par</span>
          {(
            [
              { key: "submittedAt" as const, label: "Date" },
              { key: "overallScore" as const, label: "Score" },
              { key: "userName" as const, label: "Client" },
              { key: "creditScore" as const, label: "Crédit" },
            ] as const
          ).map((s) => (
            <button
              key={s.key}
              type="button"
              className={`admin-filter-chip admin-filter-chip--sort${sort === s.key ? " active" : ""}`}
              onClick={() => {
                if (sort === s.key) setSortDesc((d) => !d);
                else {
                  setSort(s.key);
                  setSortDesc(true);
                }
              }}
            >
              {s.label}
              {sort === s.key ? (sortDesc ? " ↓" : " ↑") : ""}
            </button>
          ))}
        </div>

        {loading ? <p className="card-sub admin-identity-loading">Chargement…</p> : null}

        <div className="table-wrap admin-identity-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Document</th>
                <th>Statut</th>
                <th>Score</th>
                <th>Liveness</th>
                <th>Face</th>
                <th>Crédit</th>
                <th>Adresse</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && !loading ? (
                <tr>
                  <td colSpan={10}>Aucun dossier pour ces filtres</td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className={highlightId === r.id ? "admin-row-highlight" : undefined}>
                    <td>
                      <span className="bold">{r.userName}</span>
                      <br />
                      <span className="admin-table-sub">{r.userEmail}</span>
                    </td>
                    <td>{documentTypeLabel(r.documentType)}</td>
                    <td>
                      <span className={`badge ${identityStatusBadgeClass(r.status)}`}>
                        {statusLabel(r.status)}
                      </span>
                    </td>
                    <td className={r.overallScore != null && r.overallScore < 0.65 ? "admin-identity-low-score" : undefined}>
                      {formatScorePercent(r.overallScore)}
                    </td>
                    <td>{formatScorePercent(r.livenessScore)}</td>
                    <td>{formatScorePercent(r.faceMatchScore)}</td>
                    <td>{r.creditScore ?? "—"}</td>
                    <td>
                      <span className={`badge ${r.addressVerified ? "active" : "inactive"}`}>
                        {r.addressVerified ? "OK" : "—"}
                      </span>
                    </td>
                    <td>{formatDate(r.submittedAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openDossier(r.id)}
                      >
                        {r.status === "en_cours" ? "Traiter" : "Voir"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <IdentityReviewFloatModal
        open={reviewOpen}
        dossierId={reviewId}
        row={reviewRow}
        saving={reviewSaving}
        onClose={() => {
          setReviewOpen(false);
          setReviewId(null);
        }}
        onApprove={() => void review("approve")}
        onReject={(reason) => void review("reject", reason)}
      />
    </AdminPanelShell>
  );
}
