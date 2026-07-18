"use client";

import type { AdminUserRow } from "../admin-types";
import {
  IDENTITY_STATUS_LABELS,
  ROLE_LABELS,
} from "@/lib/admin/clients-panel-data";
import { formatDate } from "@/lib/format";

type ClientsHighlightsProps = {
  pendingKyc: AdminUserRow[];
  recentSignups: AdminUserRow[];
  topBookers: AdminUserRow[];
  onFocusUser: (userId: string) => void;
};

function ClientMiniRow({
  user,
  extra,
  onClick,
}: {
  user: AdminUserRow;
  extra?: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <li className="admin-client-mini">
      <button type="button" className="admin-client-mini__main" onClick={onClick}>
        <span className="bold">{user.name}</span>
        <span className="card-sub">{user.email}</span>
      </button>
      <span className={`badge ${user.identityStatus === "verifie" ? "active" : "pending"}`}>
        {IDENTITY_STATUS_LABELS[user.identityStatus] ?? user.identityStatus}
      </span>
      {extra ? <span className="admin-client-mini__meta">{extra}</span> : null}
    </li>
  );
}

export function ClientsHighlights({
  pendingKyc,
  recentSignups,
  topBookers,
  onFocusUser,
}: ClientsHighlightsProps) {
  if (!pendingKyc.length && !recentSignups.length && !topBookers.length) return null;

  return (
    <section className="admin-clients-highlights">
      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">KYC en revue</span>
            <span className="card-sub">Comptes en attente de validation identité</span>
          </div>
          <span className="badge pending">{pendingKyc.length}</span>
        </header>
        {pendingKyc.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucun dossier en attente</p>
        ) : (
          <ul className="admin-client-mini-list">
            {pendingKyc.map((u) => (
              <ClientMiniRow
                key={u.id}
                user={u}
                extra={<span className="card-sub">{formatDate(u.createdAt)}</span>}
                onClick={() => onFocusUser(u.id)}
              />
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Nouvelles inscriptions</span>
            <span className="card-sub">7 derniers jours</span>
          </div>
          <span className="badge active">{recentSignups.length}</span>
        </header>
        {recentSignups.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucune inscription récente</p>
        ) : (
          <ul className="admin-client-mini-list">
            {recentSignups.map((u) => (
              <ClientMiniRow
                key={u.id}
                user={u}
                extra={
                  <span className="card-sub">
                    {ROLE_LABELS[u.role] ?? u.role} · {formatDate(u.createdAt)}
                  </span>
                }
                onClick={() => onFocusUser(u.id)}
              />
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated admin-clients-top-bookers">
        <header className="card-header">
          <div>
            <span className="card-title">Clients actifs</span>
            <span className="card-sub">Plus de réservations</span>
          </div>
        </header>
        {topBookers.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucune réservation enregistrée</p>
        ) : (
          <ul className="admin-client-mini-list">
            {topBookers.map((u) => (
              <ClientMiniRow
                key={u.id}
                user={u}
                extra={
                  <span className="admin-client-mini__bookings">
                    {u.bookingsCount} réservation{u.bookingsCount > 1 ? "s" : ""}
                  </span>
                }
                onClick={() => onFocusUser(u.id)}
              />
            ))}
          </ul>
        )}
      </article>
    </section>
  );
}
