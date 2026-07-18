"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AdminKpiGrid } from "../AdminKpiGrid";
import { AdminPanelShell } from "../AdminPanelShell";
import { buildClientsKpis } from "../admin-kpis";
import type { AdminUserRow } from "../admin-types";
import { formatDate } from "@/lib/format";
import { notifyApiResponse } from "@/lib/action-feedback";
import {
  CLIENT_IDENTITY_FILTERS,
  CLIENT_ROLE_FILTERS,
  countClientFilters,
  exportClientsCsv,
  filterClientsList,
  getPendingKycUsers,
  getRecentSignups,
  getTopBookers,
  IDENTITY_STATUS_LABELS,
  ACCOUNT_STATUS_LABELS,
  ROLE_LABELS,
  type ClientIdentityFilter,
  type ClientQuickFilter,
  type ClientRoleFilter,
  type ClientSortKey,
} from "@/lib/admin/clients-panel-data";
import { ClientsCharts } from "./ClientsCharts";
import { ClientsHighlights } from "./ClientsHighlights";
import { AddUserFloatModal } from "./AddUserFloatModal";

const POLL_MS = 30_000;

type ClientsPanelProps = {
  active: boolean;
  users: AdminUserRow[];
  loading?: boolean;
  onReload: () => void;
};

export function ClientsPanel({ active, users, loading = false, onReload }: ClientsPanelProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [identityFilter, setIdentityFilter] = useState<ClientIdentityFilter>("all");
  const [roleFilter, setRoleFilter] = useState<ClientRoleFilter>("all");
  const [quickFilter, setQuickFilter] = useState<ClientQuickFilter>("all");
  const [sort, setSort] = useState<ClientSortKey>("createdAt");
  const [sortDesc, setSortDesc] = useState(true);
  const [userModalOpen, setUserModalOpen] = useState(false);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => onReload(), POLL_MS);
    return () => window.clearInterval(id);
  }, [active, onReload]);

  const counts = useMemo(() => countClientFilters(users), [users]);
  const kpis = useMemo(() => buildClientsKpis(users), [users]);
  const pendingKyc = useMemo(() => getPendingKycUsers(users), [users]);
  const recentSignups = useMemo(() => getRecentSignups(users), [users]);
  const topBookers = useMemo(() => getTopBookers(users), [users]);

  const filtered = useMemo(
    () =>
      filterClientsList(users, {
        search,
        identityFilter,
        roleFilter,
        quickFilter,
        sort,
        sortDesc,
      }),
    [users, search, identityFilter, roleFilter, quickFilter, sort, sortDesc],
  );

  function scrollToList() {
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function applyQuickFilter(next: ClientQuickFilter) {
    setQuickFilter(next);
    if (next === "kyc_pending") setIdentityFilter("en_cours");
    if (next === "verified") setIdentityFilter("verifie");
    if (next === "blocked") setIdentityFilter("all");
    scrollToList();
  }

  function focusUser(userId: string) {
    setHighlightId(userId);
    setSearch("");
    setQuickFilter("all");
    scrollToList();
    window.setTimeout(() => setHighlightId(null), 4000);
  }

  async function setRole(userId: string, role: "admin" | "user" | "chauffeur") {
    if (role === "user" && !window.confirm("Retirer les droits administrateur pour ce compte ?")) {
      return;
    }
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (await notifyApiResponse(res, { successMessage: "Rôle mis à jour." })) {
      onReload();
    }
  }

  async function setAccountStatus(userId: string, accountStatus: "active" | "blocked") {
    const label = accountStatus === "blocked" ? "bloquer" : "débloquer";
    if (!window.confirm(`Confirmer ${label} ce compte ?`)) return;
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountStatus }),
    });
    if (
      await notifyApiResponse(res, {
        successMessage: accountStatus === "blocked" ? "Compte bloqué." : "Compte débloqué.",
      })
    ) {
      onReload();
    }
  }

  async function deleteUser(user: AdminUserRow) {
    const warning =
      user.bookingsCount > 0
        ? `Ce compte a ${user.bookingsCount} réservation(s). La suppression est définitive côté accès (historique conservé).`
        : "La suppression est définitive côté accès.";
    if (!window.confirm(`Supprimer ${user.name} (${user.email}) ?\n\n${warning}`)) return;
    const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
    if (await notifyApiResponse(res, { successMessage: "Compte supprimé." })) {
      onReload();
    }
  }

  return (
    <AdminPanelShell
      active={active}
      id="panel-clients"
      tag="Principal"
      icon="fa-users"
      title="Clients & comptes"
      subtitle={`${filtered.length} affiché(s) sur ${users.length} · ${counts.with_bookings} avec réservation`}
      actions={
        <>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => setUserModalOpen(true)}
          >
            <i className="fas fa-user-plus" aria-hidden /> Ajouter un utilisateur
          </button>
          <button type="button" className="btn btn-outline" onClick={onReload} disabled={loading}>
            <i className="fas fa-rotate" aria-hidden /> Actualiser
          </button>
          <button type="button" className="btn btn-outline" onClick={() => exportClientsCsv(filtered)}>
            <i className="fas fa-file-csv" aria-hidden /> Exporter CSV
          </button>
        </>
      }
    >
      <AddUserFloatModal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        onCreated={onReload}
      />
      <ClientsCharts active={active} users={users} />

      <div className="admin-welcome-banner admin-clients-banner">
        <div className="admin-welcome-text">
          <h2>Gestion des comptes</h2>
          <p>
            <strong>{users.length}</strong> compte{users.length > 1 ? "s" : ""} ·{" "}
            <strong>{counts.verified}</strong> identité(s) vérifiée(s) ·{" "}
            {counts.with_bookings} client(s) actif(s)
          </p>
          <span
            className={`admin-health-pill admin-health-pill--${
              counts.kyc_pending > 0 || counts.unverified_contact > 0 ? "warn" : "ok"
            }`}
          >
            {counts.kyc_pending > 0
              ? `${counts.kyc_pending} KYC en revue`
              : counts.unverified_contact > 0
                ? `${counts.unverified_contact} contact(s) non vérifié(s)`
                : "Comptes à jour"}
          </span>
        </div>
        <div className="admin-welcome-alerts">
          {counts.kyc_pending > 0 ? (
            <button
              type="button"
              className="admin-alert-pill warn"
              onClick={() => applyQuickFilter("kyc_pending")}
            >
              {counts.kyc_pending} KYC en revue
            </button>
          ) : (
            <span className="admin-alert-pill ok">KYC à jour</span>
          )}
          {recentSignups.length > 0 ? (
            <span className="admin-alert-pill" style={{ borderColor: "var(--gold-border)", color: "var(--gold)" }}>
              {recentSignups.length} inscription(s) / 7 j
            </span>
          ) : null}
          {counts.admin > 0 ? (
            <span className="admin-alert-pill" style={{ borderColor: "rgba(124,58,237,0.35)", color: "#7c3aed" }}>
              {counts.admin} admin(s)
            </span>
          ) : null}
        </div>
      </div>

      <AdminKpiGrid items={kpis} />

      <div className="admin-module-grid admin-clients-modules">
        {(
          [
            {
              id: "all" as const,
              label: "Tous les comptes",
              value: counts.all,
              hint: "Inventaire complet",
              tone: "gold",
              icon: "fa-users",
            },
            {
              id: "kyc_pending" as const,
              label: "KYC en revue",
              value: counts.kyc_pending,
              hint: "Validation identité",
              tone: "warning",
              icon: "fa-id-card",
            },
            {
              id: "with_bookings" as const,
              label: "Avec réservation",
              value: counts.with_bookings,
              hint: "Clients actifs",
              tone: "green",
              icon: "fa-calendar-check",
            },
            {
              id: "blocked" as const,
              label: "Comptes bloqués",
              value: counts.blocked,
              hint: "Accès suspendu",
              tone: "red",
              icon: "fa-ban",
            },
            {
              id: "unverified_contact" as const,
              label: "Contact non vérifié",
              value: counts.unverified_contact,
              hint: "Email ou téléphone",
              tone: "red",
              icon: "fa-envelope",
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

      <ClientsHighlights
        pendingKyc={pendingKyc}
        recentSignups={recentSignups}
        topBookers={topBookers}
        onFocusUser={focusUser}
      />

      <div className="admin-clients-charts">
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Statut identité</span>
              <span className="card-sub">Répartition KYC</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartClientsIdentity" />
          </div>
        </div>
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Rôles plateforme</span>
              <span className="card-sub">Clients · chauffeurs · admins</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartClientsRole" />
          </div>
        </div>
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Inscriptions</span>
              <span className="card-sub">30 derniers jours</span>
            </div>
          </div>
          <div className="chart-wrap">
            <canvas id="chartClientsSignups" />
          </div>
        </div>
      </div>

      <div className="card card-elevated" ref={listRef} id="clients-list">
        <div className="card-header">
          <div>
            <span className="card-title">Liste des comptes</span>
            <span className="card-sub">{filtered.length} résultat(s)</span>
          </div>
        </div>

        <div className="admin-bookings-toolbar">
          <div className="admin-bookings-filters">
            {CLIENT_IDENTITY_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`admin-filter-chip${identityFilter === f.id ? " active" : ""}${
                  f.id === "en_cours" && counts.en_cours > 0 ? " warn" : ""
                }`}
                onClick={() => {
                  setIdentityFilter(f.id);
                  setQuickFilter("all");
                }}
              >
                {f.label}
                <span className="admin-filter-chip-count">{counts[f.id]}</span>
              </button>
            ))}
          </div>
          <div className="admin-bookings-filters">
            {CLIENT_ROLE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`admin-filter-chip${roleFilter === f.id ? " active" : ""}`}
                onClick={() => setRoleFilter(f.id)}
              >
                {f.label}
                <span className="admin-filter-chip-count">{counts[f.id]}</span>
              </button>
            ))}
          </div>
          <div className="admin-bookings-toolbar-row">
            <input
              className="admin-select admin-field--grow"
              placeholder="Rechercher nom, email, profil…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="admin-select"
              value={sort}
              onChange={(e) => setSort(e.target.value as ClientSortKey)}
            >
              <option value="createdAt">Tri : inscription</option>
              <option value="name">Tri : nom</option>
              <option value="bookings">Tri : réservations</option>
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
                <th>Nom</th>
                <th>Email</th>
                <th>Profil</th>
                <th>Identité</th>
                <th>Vérifications</th>
                <th>Réservations</th>
                <th>Rôle</th>
                <th>Statut</th>
                <th>Actions</th>
                <th>Inscrit le</th>
              </tr>
            </thead>
            <tbody>
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={10} className="admin-bookings-empty">
                    Chargement…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="admin-bookings-empty">
                    Aucun compte pour ces filtres
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr
                    key={u.id}
                    id={`client-row-${u.id}`}
                    className={highlightId === u.id ? "admin-row-highlight" : undefined}
                  >
                    <td className="bold">{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.profileType}</td>
                    <td>
                      <span
                        className={`badge ${
                          u.identityStatus === "verifie"
                            ? "active"
                            : u.identityStatus === "en_cours"
                              ? "pending"
                              : "danger"
                        }`}
                      >
                        {IDENTITY_STATUS_LABELS[u.identityStatus] ?? u.identityStatus}
                      </span>
                    </td>
                    <td className="admin-client-verifications">
                      <span className={u.emailVerified ? "is-ok" : "is-missing"} title="Email">
                        <i className="fas fa-envelope" aria-hidden /> {u.emailVerified ? "OK" : "—"}
                      </span>
                      <span className={u.phoneVerified ? "is-ok" : "is-missing"} title="Téléphone">
                        <i className="fas fa-mobile-screen" aria-hidden /> {u.phoneVerified ? "OK" : "—"}
                      </span>
                    </td>
                    <td>
                      <strong>{u.bookingsCount}</strong>
                    </td>
                    <td>
                      <select
                        className="admin-select"
                        value={u.role}
                        disabled={u.accountStatus === "deleted"}
                        onChange={(e) =>
                          void setRole(u.id, e.target.value as "admin" | "user" | "chauffeur")
                        }
                        aria-label={`Rôle de ${u.name}`}
                      >
                        <option value="user">{ROLE_LABELS.user}</option>
                        <option value="chauffeur">{ROLE_LABELS.chauffeur}</option>
                        <option value="admin">{ROLE_LABELS.admin}</option>
                      </select>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          u.accountStatus === "active"
                            ? "active"
                            : u.accountStatus === "blocked"
                              ? "danger"
                              : ""
                        }`}
                      >
                        {ACCOUNT_STATUS_LABELS[u.accountStatus] ?? u.accountStatus}
                      </span>
                    </td>
                    <td className="admin-client-actions">
                      {u.accountStatus === "deleted" ? (
                        <span className="admin-muted">—</span>
                      ) : (
                        <div className="admin-inline-actions">
                          {u.accountStatus === "active" ? (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => void setAccountStatus(u.id, "blocked")}
                            >
                              Bloquer
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => void setAccountStatus(u.id, "active")}
                            >
                              Débloquer
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-outline btn-sm btn-danger"
                            onClick={() => void deleteUser(u)}
                          >
                            Supprimer
                          </button>
                        </div>
                      )}
                    </td>
                    <td>{formatDate(u.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminPanelShell>
  );
}
