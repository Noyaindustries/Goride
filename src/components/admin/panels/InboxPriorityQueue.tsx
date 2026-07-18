"use client";

import type { AdminInboxPayload } from "@/lib/admin/inbox-data";
import {
  contactTypeLabel,
  getInboxPriorityQueue,
  inboxStatusBadge,
  inboxStatusLabel,
  type InboxTab,
} from "@/lib/admin/inbox-panel-data";
import { formatDate } from "@/lib/format";

type InboxPriorityQueueProps = {
  data: AdminInboxPayload;
  onSelectTab: (tab: InboxTab) => void;
};

export function InboxPriorityQueue({ data, onSelectTab }: InboxPriorityQueueProps) {
  const items = getInboxPriorityQueue(data);
  if (!items.length) return null;

  return (
    <section className="card card-elevated admin-inbox-priority">
      <div className="card-header">
        <div>
          <span className="card-title">Priorité — à traiter</span>
          <span className="card-sub">{items.length} élément(s) nécessitent une action</span>
        </div>
        <span className="badge danger">{items.length}</span>
      </div>
      <ul className="admin-inbox-priority-list">
        {items.map((item) => {
          if (item.kind === "contact") {
            const l = item.row;
            return (
              <li key={`c-${l.id}`}>
                <button type="button" className="admin-inbox-priority-item" onClick={() => onSelectTab("contact")}>
                  <span className="admin-inbox-priority-icon" aria-hidden>
                    <i className="fas fa-envelope" />
                  </span>
                  <span className="admin-inbox-priority-body">
                    <span className="bold">{l.name}</span>
                    <span className="card-sub">
                      {contactTypeLabel(l.type)} · {l.email}
                    </span>
                  </span>
                  <span className={`badge ${inboxStatusBadge(l.status)}`}>
                    {inboxStatusLabel("contact", l.status)}
                  </span>
                  <span className="admin-inbox-priority-date">{formatDate(l.createdAt)}</span>
                </button>
              </li>
            );
          }
          if (item.kind === "support") {
            const t = item.row;
            return (
              <li key={`s-${t.id}`}>
                <button type="button" className="admin-inbox-priority-item" onClick={() => onSelectTab("support")}>
                  <span className="admin-inbox-priority-icon" aria-hidden>
                    <i className="fas fa-comments" />
                  </span>
                  <span className="admin-inbox-priority-body">
                    <span className="bold">{t.userName ?? "Visiteur"}</span>
                    <span className="card-sub">{t.lastMessage ?? "Sans message"}</span>
                  </span>
                  <span className={`badge ${inboxStatusBadge(t.status)}`}>
                    {inboxStatusLabel("support", t.status)}
                  </span>
                  <span className="admin-inbox-priority-date">{formatDate(t.updatedAt)}</span>
                </button>
              </li>
            );
          }
          const r = item.row;
          return (
            <li key={`g-${r.id}`}>
              <button type="button" className="admin-inbox-priority-item" onClick={() => onSelectTab("gdpr")}>
                <span className="admin-inbox-priority-icon" aria-hidden>
                  <i className="fas fa-user-shield" />
                </span>
                <span className="admin-inbox-priority-body">
                  <span className="bold">{r.userName}</span>
                  <span className="card-sub">
                    {r.type === "delete" ? "Suppression" : "Export"} · {r.userEmail}
                  </span>
                </span>
                <span className={`badge ${inboxStatusBadge(r.status)}`}>
                  {inboxStatusLabel("gdpr", r.status)}
                </span>
                <span className="admin-inbox-priority-date">{formatDate(r.requestedAt)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

