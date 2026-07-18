"use client";

import { ChauffeurPanelShell } from "../ChauffeurPanelShell";
import { chauffeurPanelMeta } from "../chauffeur-data";
import type { ChauffeurMissionRow } from "@/lib/chauffeur/types";
import { formatDate } from "@/lib/format";

type Props = {
  active: boolean;
  missions: ChauffeurMissionRow[];
};

export function ChauffeurNotificationsPanel({ active, missions }: Props) {
  const meta = chauffeurPanelMeta.notifications;
  const alerts = missions
    .filter((m) => m.status === "assigned" || m.status === "en_route")
    .slice(0, 12)
    .map((m) => ({
      id: m.id,
      title:
        m.status === "assigned"
          ? `Nouvelle mission : ${m.clientName}`
          : `Trajet en cours — ${m.clientName}`,
      body: `${m.vehicleName} · ${m.pickupLabel}`,
      date: m.scheduledStart,
      type: m.status === "assigned" ? "warn" : "info",
    }));

  return (
    <ChauffeurPanelShell
      active={active}
      id="ch-panel-notifications"
      tag={meta.tag}
      title={meta.label}
      subtitle="Alertes liées à vos missions et à votre activité."
    >
      {alerts.length ? (
        <ul className="ch-mission-list" style={{ listStyle: "none" }}>
          {alerts.map((a) => (
            <li
              key={a.id}
              className="ch-mission"
              style={{ gridTemplateColumns: "1fr auto" }}
            >
              <div>
                <h4 style={{ fontSize: "0.92rem" }}>{a.title}</h4>
                <p style={{ fontSize: "0.8rem", color: "var(--ch-muted)", marginTop: "0.2rem" }}>
                  {a.body}
                </p>
              </div>
              <span className={`ch-badge ${a.type === "warn" ? "assigned" : "en_route"}`}>
                {formatDate(a.date)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="ch-empty">
          <div className="ch-empty-icon">
            <i className="fas fa-bell-slash" />
          </div>
          <p>Aucune alerte pour le moment.</p>
        </div>
      )}
    </ChauffeurPanelShell>
  );
}

