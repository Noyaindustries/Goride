"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AdminKpiGrid } from "../AdminKpiGrid";
import { AdminPanelShell } from "../AdminPanelShell";
import { buildPromotionsKpis } from "../admin-kpis";
import type { AdminPromoCampaignRow } from "../admin-types";
import { formatDate, formatPrice } from "@/lib/format";
import { notifyApiResponse } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";
import {
  countPromoFilters,
  exportPromotionsCsv,
  filterPromotionsList,
  getExpiringCampaigns,
  getQuotaFullCampaigns,
  getTopRedeemedCampaigns,
  isCampaignExpired,
  isCampaignExpiringSoon,
  isCampaignQuotaFull,
  KIND_LABELS,
  PROMO_KIND_FILTERS,
  PROMO_STATUS_FILTERS,
  type PromoKindFilter,
  type PromoQuickFilter,
  type PromoSortKey,
  type PromoStatusFilter,
} from "@/lib/admin/promotions-panel-data";
import {
  buildPromoFormPayload,
  emptyPromoForm,
  promoFormFromRow,
  type PromoFormState,
} from "@/lib/admin/promotions-form";
import { PromotionsCharts } from "./PromotionsCharts";
import { PromotionsForm } from "./PromotionsForm";
import { PromotionsHighlights } from "./PromotionsHighlights";

const POLL_MS = 30_000;

type PromotionsPanelProps = {
  active: boolean;
};

export function PromotionsPanel({ active }: PromotionsPanelProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [campaigns, setCampaigns] = useState<AdminPromoCampaignRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<PromoFormState>(emptyPromoForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<PromoKindFilter>("all");
  const [statusFilter, setStatusFilter] = useState<PromoStatusFilter>("all");
  const [quickFilter, setQuickFilter] = useState<PromoQuickFilter>("all");
  const [sort, setSort] = useState<PromoSortKey>("createdAt");
  const [sortDesc, setSortDesc] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/promotions");
      if (!res.ok) throw new Error("Accès refusé");
      const data = (await res.json()) as AdminPromoCampaignRow[];
      setCampaigns(data);
    } catch {
      const msg = "Impossible de charger les campagnes.";
      toast.error(msg);
      setError(msg);
      setCampaigns([]);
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

  const counts = useMemo(() => countPromoFilters(campaigns), [campaigns]);
  const kpis = useMemo(() => buildPromotionsKpis(campaigns), [campaigns]);
  const expiring = useMemo(() => getExpiringCampaigns(campaigns), [campaigns]);
  const topRedeemed = useMemo(() => getTopRedeemedCampaigns(campaigns), [campaigns]);
  const quotaFull = useMemo(() => getQuotaFullCampaigns(campaigns), [campaigns]);

  const filtered = useMemo(
    () =>
      filterPromotionsList(campaigns, {
        search,
        kindFilter,
        statusFilter,
        quickFilter,
        sort,
        sortDesc,
      }),
    [campaigns, search, kindFilter, statusFilter, quickFilter, sort, sortDesc],
  );

  const totalRedemptions = useMemo(
    () => campaigns.reduce((s, c) => s + c.redemptionCount, 0),
    [campaigns],
  );

  function scrollToList() {
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function applyQuickFilter(next: PromoQuickFilter) {
    setQuickFilter(next);
    scrollToList();
  }

  function focusCampaign(id: string) {
    const row = campaigns.find((c) => c.id === id);
    if (row) startEdit(row);
    setHighlightId(id);
    scrollToList();
    window.setTimeout(() => setHighlightId(null), 4000);
  }

  const editingRow = useMemo(
    () => (editingId ? campaigns.find((c) => c.id === editingId) ?? null : null),
    [campaigns, editingId],
  );

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyPromoForm());
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyPromoForm());
    setFormOpen(true);
  }

  function startEdit(row: AdminPromoCampaignRow) {
    setEditingId(row.id);
    setForm(promoFormFromRow(row));
    setFormOpen(true);
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = buildPromoFormPayload(form);

    const res = await fetch(
      editingId ? `/api/admin/promotions/${editingId}` : "/api/admin/promotions",
      {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );

    setSaving(false);
    if (
      !(await notifyApiResponse(res, {
        successMessage: editingId ? "Campagne mise à jour." : "Campagne créée.",
      }))
    ) {
      return;
    }
    closeForm();
    await load();
  }

  async function toggleActive(row: AdminPromoCampaignRow) {
    const res = await fetch(`/api/admin/promotions/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !row.isActive }),
    });
    if (
      await notifyApiResponse(res, {
        successMessage: row.isActive ? "Campagne désactivée." : "Campagne activée.",
      })
    ) {
      await load();
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Supprimer cette campagne ? Les utilisations passées seront effacées.")) {
      return;
    }
    const res = await fetch(`/api/admin/promotions/${id}`, { method: "DELETE" });
    if (!(await notifyApiResponse(res, { successMessage: "Campagne supprimée." }))) {
      setError("Suppression impossible (campagnes déjà utilisées ?).");
      return;
    }
    if (editingId === id) closeForm();
    await load();
  }

  return (
    <AdminPanelShell
      active={active}
      id="panel-promotions"
      tag="Marketing"
      icon="fa-bullhorn"
      title="Promotions & codes"
      subtitle={`${filtered.length} affiché(s) sur ${campaigns.length} · ${totalRedemptions} utilisation(s)`}
      actions={
        <>
          <button type="button" className="btn btn-outline" onClick={() => void load()} disabled={loading}>
            <i className="fas fa-rotate" aria-hidden /> Actualiser
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => exportPromotionsCsv(filtered)}
            disabled={filtered.length === 0}
          >
            Exporter CSV
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={openCreateForm}
          >
            <i className="fas fa-plus" aria-hidden /> Nouvelle campagne
          </button>
        </>
      }
    >
      <PromotionsCharts active={active} campaigns={campaigns} />

      {error ? <p className="admin-promo-error">{error}</p> : null}

      <div className="admin-welcome-banner admin-promotions-banner">
        <div className="admin-welcome-text">
          <h2>Codes promo & fidélité</h2>
          <p>
            <strong>{counts.active}</strong> campagne(s) active(s) ·{" "}
            <strong>{totalRedemptions}</strong> utilisation(s) cumulée(s)
          </p>
          <span
            className={`admin-health-pill admin-health-pill--${
              counts.expiring > 0 || counts.quota_full > 0 ? "warn" : "ok"
            }`}
          >
            {counts.expiring > 0
              ? `${counts.expiring} expire(nt) bientôt`
              : counts.quota_full > 0
                ? `${counts.quota_full} quota(s) atteint(s)`
                : "Promotions à jour"}
          </span>
        </div>
        <div className="admin-welcome-alerts">
          {counts.expiring > 0 ? (
            <button
              type="button"
              className="admin-alert-pill warn"
              onClick={() => applyQuickFilter("expiring")}
            >
              {counts.expiring} échéance(s) proche
            </button>
          ) : (
            <span className="admin-alert-pill ok">Échéances OK</span>
          )}
          {counts.flash > 0 ? (
            <span className="admin-alert-pill" style={{ borderColor: "var(--gold-border)", color: "var(--gold)" }}>
              {counts.flash} offre(s) flash
            </span>
          ) : null}
          {counts.corporate > 0 ? (
            <span className="admin-alert-pill" style={{ borderColor: "rgba(124,58,237,0.35)", color: "#7c3aed" }}>
              {counts.corporate} corporate
            </span>
          ) : null}
        </div>
      </div>

      <AdminKpiGrid items={kpis} />

      <div className="admin-module-grid admin-promotions-modules">
        {(
          [
            {
              id: "all" as const,
              label: "Toutes campagnes",
              value: counts.all,
              hint: "Inventaire complet",
              tone: "gold",
              icon: "fa-tags",
            },
            {
              id: "active" as const,
              label: "Actives",
              value: counts.active,
              hint: "Utilisables maintenant",
              tone: "success",
              icon: "fa-circle-check",
            },
            {
              id: "flash" as const,
              label: "Offres flash",
              value: counts.flash,
              hint: "Durée limitée",
              tone: "warning",
              icon: "fa-bolt",
            },
            {
              id: "expiring" as const,
              label: "Expire bientôt",
              value: counts.expiring,
              hint: "Sous 7 jours",
              tone: "warning",
              icon: "fa-hourglass-half",
            },
            {
              id: "quota_full" as const,
              label: "Quota atteint",
              value: counts.quota_full,
              hint: "Plafond utilisé",
              tone: "danger",
              icon: "fa-ban",
            },
            {
              id: "inactive" as const,
              label: "Inactives",
              value: counts.inactive,
              hint: "Désactivées ou expirées",
              tone: "info",
              icon: "fa-pause",
            },
          ] as const
        ).map((mod) => (
          <button
            key={mod.id}
            type="button"
            className={`admin-module-card tone-${mod.tone}${quickFilter === mod.id ? " is-selected" : ""}`}
            onClick={() => applyQuickFilter(mod.id)}
          >
            <span className="admin-module-glow" aria-hidden />
            <span className="admin-module-head">
              <span className="admin-module-icon">
                <i className={`fas ${mod.icon}`} aria-hidden />
              </span>
              <i className="fas fa-arrow-right admin-module-arrow" aria-hidden />
            </span>
            <span className="admin-module-value">{mod.value}</span>
            <span className="admin-module-label">{mod.label}</span>
            <span className="admin-module-hint">{mod.hint}</span>
          </button>
        ))}
      </div>

      <PromotionsHighlights
        expiring={expiring}
        topRedeemed={topRedeemed}
        quotaFull={quotaFull}
        onFocusCampaign={focusCampaign}
      />

      <div className="admin-promotions-charts">
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Types de campagne</span>
              <span className="card-sub">Standard · flash · corporate · parrainage</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartPromoKind" />
          </div>
        </div>
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Statut</span>
              <span className="card-sub">Actives vs inactives</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartPromoStatus" />
          </div>
        </div>
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Top utilisations</span>
              <span className="card-sub">Codes les plus appliqués</span>
            </div>
          </div>
          <div className="chart-wrap">
            <canvas id="chartPromoRedemptions" />
          </div>
        </div>
      </div>

      <PromotionsForm
        open={formOpen}
        form={form}
        editingId={editingId}
        editingRow={editingRow}
        saving={saving}
        onChange={setForm}
        onSubmit={(e) => void submitForm(e)}
        onClose={closeForm}
      />

      <div className="card card-elevated" ref={listRef} id="promotions-list">
        <div className="card-header">
          <div>
            <span className="card-title">Liste des campagnes</span>
            <span className="card-sub">{filtered.length} résultat(s)</span>
          </div>
        </div>

        <div className="admin-bookings-toolbar">
          <div className="admin-bookings-filters">
            {PROMO_KIND_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`admin-filter-chip${kindFilter === f.id ? " active" : ""}`}
                onClick={() => {
                  setKindFilter(f.id);
                  setQuickFilter("all");
                }}
              >
                {f.label}
                <span className="admin-filter-chip-count">{counts[f.id]}</span>
              </button>
            ))}
          </div>
          <div className="admin-bookings-filters">
            {PROMO_STATUS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`admin-filter-chip${statusFilter === f.id ? " active" : ""}`}
                onClick={() => setStatusFilter(f.id)}
              >
                {f.label}
                <span className="admin-filter-chip-count">{counts[f.id]}</span>
              </button>
            ))}
          </div>
          <div className="admin-bookings-toolbar-row">
            <input
              className="admin-select admin-field--grow"
              placeholder="Rechercher code, titre, organisation…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="admin-select"
              value={sort}
              onChange={(e) => setSort(e.target.value as PromoSortKey)}
              aria-label="Tri des campagnes"
            >
              <option value="createdAt">Tri : création</option>
              <option value="code">Tri : code</option>
              <option value="redemptions">Tri : utilisations</option>
            </select>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSortDesc((d) => !d)}
              aria-label={sortDesc ? "Tri décroissant" : "Tri croissant"}
            >
              <i className={`fas fa-arrow-${sortDesc ? "down" : "up"}`} aria-hidden />
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Titre</th>
                <th>Remise</th>
                <th>Utilisations</th>
                <th>Validité</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && campaigns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="admin-bookings-empty">
                    Chargement…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="admin-bookings-empty">
                    Aucune campagne pour ces filtres
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const expired = isCampaignExpired(c);
                  const expiringSoon = isCampaignExpiringSoon(c);
                  const full = isCampaignQuotaFull(c);
                  return (
                    <tr
                      key={c.id}
                      id={`promo-row-${c.id}`}
                      className={highlightId === c.id ? "admin-row-highlight" : undefined}
                    >
                      <td className="bold">
                        {c.code}
                        <span className="admin-table-sub">{KIND_LABELS[c.kind] ?? c.kind}</span>
                      </td>
                      <td>
                        {c.title}
                        {c.organizationName ? (
                          <span className="admin-table-sub">{c.organizationName}</span>
                        ) : null}
                      </td>
                      <td>
                        {c.discountType === "percent"
                          ? `−${c.discountValue} %`
                          : formatPrice(c.discountValue, "XOF")}
                      </td>
                      <td>
                        <strong>{c.redemptionCount}</strong>
                        {c.maxRedemptions != null ? ` / ${c.maxRedemptions}` : ""}
                        {full ? <span className="admin-table-sub">Quota atteint</span> : null}
                      </td>
                      <td>
                        {c.validUntil || c.flashEndsAt ? (
                          formatDate(c.flashEndsAt ?? c.validUntil ?? c.createdAt)
                        ) : (
                          <span className="admin-table-muted">Sans limite</span>
                        )}
                        {expiringSoon ? <span className="admin-table-sub">Expire bientôt</span> : null}
                        {expired ? <span className="admin-table-sub">Expirée</span> : null}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            !c.isActive || expired ? "inactive" : expiringSoon ? "pending" : "active"
                          }`}
                        >
                          {!c.isActive ? "Inactive" : expired ? "Expirée" : "Active"}
                        </span>
                      </td>
                      <td>
                        <div className="admin-table-actions">
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => startEdit(c)}>
                            Modifier
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => void toggleActive(c)}
                          >
                            {c.isActive ? "Désactiver" : "Activer"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm admin-btn-danger"
                            onClick={() => void remove(c.id)}
                          >
                            Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminPanelShell>
  );
}
