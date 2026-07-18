"use client";

import { ChauffeurPanelShell } from "../ChauffeurPanelShell";
import { chauffeurPanelMeta } from "../chauffeur-data";
import type { ChauffeurMissionRow } from "@/lib/chauffeur/types";

const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

type Props = {
  active: boolean;
  missions: ChauffeurMissionRow[];
};

export function ChauffeurPlanningPanel({ active, missions }: Props) {
  const meta = chauffeurPanelMeta.planning;
  const start = new Date();
  start.setDate(start.getDate() - start.getDay() + 1);
  const week: { label: string; date: Date; items: ChauffeurMissionRow[] }[] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const dayEnd = new Date(d);
    dayEnd.setHours(23, 59, 59, 999);
    week.push({
      label: DAYS[i],
      date: d,
      items: missions.filter((m) => {
        const s = new Date(m.scheduledStart);
        return s >= d && s <= dayEnd && m.status !== "annulee";
      }),
    });
  }

  return (
    <ChauffeurPanelShell
      active={active}
      id="ch-panel-planning"
      tag={meta.tag}
      title={meta.label}
      subtitle="Vue hebdomadaire de vos missions assignées."
    >
      <div
        className="ch-grid-2"
        style={{ gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))" }}
      >
        {week.map((day) => (
          <div className="ch-card" key={day.label}>
            <div className="ch-card-head">
              <h3>
                {day.label} {day.date.getDate()}
              </h3>
              <span className="ch-badge assigned">{day.items.length}</span>
            </div>
            <div className="ch-card-body" style={{ minHeight: 80 }}>
              {day.items.length ? (
                day.items.map((m) => (
                  <p key={m.id} style={{ fontSize: "0.78rem", marginBottom: "0.4rem" }}>
                    <strong>
                      {new Date(m.scheduledStart).toLocaleTimeString("fr-FR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </strong>
                    {" — "}
                    {m.clientName}
                  </p>
                ))
              ) : (
                <p style={{ fontSize: "0.78rem", color: "var(--ch-muted)" }}>Libre</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </ChauffeurPanelShell>
  );
}

