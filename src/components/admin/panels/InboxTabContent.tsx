"use client";

import { Fragment } from "react";
import type { AdminInboxPayload } from "@/lib/admin/inbox-data";
import {
  contactTypeLabel,
  filterAvailabilityAlerts,
  filterContactLeads,
  filterDataRequests,
  filterSupportThreads,
  inboxStatusBadge,
  inboxStatusLabel,
  type InboxTab,
} from "@/lib/admin/inbox-panel-data";
import { formatDate, formatPrice } from "@/lib/format";
import { DEFAULT_CURRENCY } from "@/lib/currency";

const CONTACT_STATUSES = ["new", "in_progress", "closed"] as const;
const SUPPORT_STATUSES = ["open", "human_requested", "resolved"] as const;
const GDPR_STATUSES = ["pending", "processing", "completed", "rejected"] as const;

type InboxTabContentProps = {
  tab: InboxTab;
  data: AdminInboxPayload;
  search: string;
  statusFilter: string;
  expandedThread: string | null;
  threadMessages: { role: string; content: string; createdAt: string }[];
  onLoadThread: (id: string) => void;
  onPatchContact: (id: string, status: string) => void;
  onPatchSupport: (id: string, status: string) => void;
  onPatchGdpr: (id: string, status: string) => void;
};

export function InboxTabContent({
  tab,
  data,
  search,
  statusFilter,
  expandedThread,
  threadMessages,
  onLoadThread,
  onPatchContact,
  onPatchSupport,
  onPatchGdpr,
}: InboxTabContentProps) {
  if (tab === "contact") {
    const rows = filterContactLeads(data.contactLeads, search, statusFilter);
    return (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Contact</th>
              <th>Entreprise</th>
              <th>Type</th>
              <th>Source</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7}>Aucune demande contact</td>
              </tr>
            ) : (
              rows.map((l) => (
                <tr key={l.id} className={l.status === "new" ? "admin-row-highlight" : undefined}>
                  <td>{formatDate(l.createdAt)}</td>
                  <td className="bold">
                    {l.name}
                    <br />
                    <a href={`mailto:${l.email}`} className="admin-table-sub">
                      {l.email}
                    </a>
                  </td>
                  <td>
                    {l.company ?? "—"}
                    {l.fleetSize ? (
                      <>
                        <br />
                        <span className="admin-table-sub">{l.fleetSize}</span>
                      </>
                    ) : null}
                  </td>
                  <td>{contactTypeLabel(l.type)}</td>
                  <td>{l.source}</td>
                  <td>
                    <span className={`badge ${inboxStatusBadge(l.status)}`}>
                      {inboxStatusLabel("contact", l.status)}
                    </span>
                  </td>
                  <td>
                    <select
                      className="admin-select"
                      value={l.status}
                      onChange={(e) => onPatchContact(l.id, e.target.value)}
                      aria-label={`Statut ${l.name}`}
                    >
                      {CONTACT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {inboxStatusLabel("contact", s)}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  if (tab === "support") {
    const rows = filterSupportThreads(data.supportThreads, search, statusFilter);
    return (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Mise à jour</th>
              <th>Client</th>
              <th>Mode</th>
              <th>Dernier message</th>
              <th>Msgs</th>
              <th>Statut</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7}>Aucune conversation</td>
              </tr>
            ) : (
              rows.map((t) => (
                <Fragment key={t.id}>
                  <tr className={t.status === "human_requested" ? "admin-row-highlight" : undefined}>
                    <td>{formatDate(t.updatedAt)}</td>
                    <td>
                      <span className="bold">{t.userName ?? "Visiteur"}</span>
                      {t.userEmail ? (
                        <>
                          <br />
                          <span className="admin-table-sub">{t.userEmail}</span>
                        </>
                      ) : null}
                    </td>
                    <td>{t.mode}</td>
                    <td className="admin-inbox-message-preview">{t.lastMessage ?? "—"}</td>
                    <td>{t.messageCount}</td>
                    <td>
                      <span className={`badge ${inboxStatusBadge(t.status)}`}>
                        {inboxStatusLabel("support", t.status)}
                      </span>
                    </td>
                    <td>
                      <div className="admin-booking-actions">
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => onLoadThread(t.id)}>
                          {expandedThread === t.id ? "Masquer" : "Voir"}
                        </button>
                        <select
                          className="admin-select"
                          value={t.status}
                          onChange={(e) => onPatchSupport(t.id, e.target.value)}
                          aria-label="Statut conversation"
                        >
                          {SUPPORT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {inboxStatusLabel("support", s)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                  {expandedThread === t.id ? (
                    <tr key={`${t.id}-msgs`}>
                      <td colSpan={7} className="admin-inbox-thread-expand">
                        <ul className="admin-inbox-messages">
                          {threadMessages.map((m) => (
                            <li
                              key={`${m.createdAt}-${m.role}-${m.content.slice(0, 24)}`}
                              className={m.role === "user" ? "is-user" : "is-assistant"}
                            >
                              <div className="admin-inbox-message-head">
                                <strong>{m.role === "user" ? "Client" : "Assistant"}</strong>
                                <span>{formatDate(m.createdAt)}</span>
                              </div>
                              <p>{m.content}</p>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  if (tab === "gdpr") {
    const rows = filterDataRequests(data.dataRequests, search, statusFilter);
    return (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Client</th>
              <th>Type</th>
              <th>Statut</th>
              <th>Terminée</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6}>Aucune demande RGPD</td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className={r.status === "pending" ? "admin-row-highlight" : undefined}>
                  <td>{formatDate(r.requestedAt)}</td>
                  <td className="bold">
                    {r.userName}
                    <br />
                    <span className="admin-table-sub">{r.userEmail}</span>
                  </td>
                  <td>{r.type === "delete" ? "Suppression" : "Export"}</td>
                  <td>
                    <span className={`badge ${inboxStatusBadge(r.status)}`}>
                      {inboxStatusLabel("gdpr", r.status)}
                    </span>
                  </td>
                  <td>{r.completedAt ? formatDate(r.completedAt) : "—"}</td>
                  <td>
                    <select
                      className="admin-select"
                      value={r.status}
                      onChange={(e) => onPatchGdpr(r.id, e.target.value)}
                      aria-label="Statut RGPD"
                    >
                      {GDPR_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {inboxStatusLabel("gdpr", s)}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  const rows = filterAvailabilityAlerts(data.availabilityAlerts, search);
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Client</th>
            <th>Ville</th>
            <th>Catégorie</th>
            <th>Période</th>
            <th>Budget max</th>
            <th>Statut</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={7}>Aucune alerte active</td>
            </tr>
          ) : (
            rows.map((a) => (
              <tr key={a.id}>
                <td>{formatDate(a.createdAt)}</td>
                <td className="bold">
                  {a.userName}
                  <br />
                  <span className="admin-table-sub">{a.userEmail}</span>
                </td>
                <td>{a.city ?? "—"}</td>
                <td>{a.category ?? "—"}</td>
                <td>
                  {a.startDate ?? "—"} → {a.endDate ?? "—"}
                </td>
                <td>
                  {a.maxPrice != null ? formatPrice(a.maxPrice, DEFAULT_CURRENCY) : "—"}
                </td>
                <td>
                  <span className={`badge ${inboxStatusBadge(a.status)}`}>{a.status}</span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

