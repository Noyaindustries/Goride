"use client";

import { ChauffeurPanelShell } from "../ChauffeurPanelShell";
import { MissionCard } from "../MissionCard";
import type { ChauffeurMissionRow } from "@/lib/chauffeur/types";
import { chauffeurPanelMeta } from "../chauffeur-data";

type Props = {
  active: boolean;
  missions: ChauffeurMissionRow[];
  onMissionAction: (id: string, status: string) => void;
};

function nextAction(status: string): { label: string; next: string } | null {
  if (status === "assigned") return { label: "En route", next: "en_route" };
  if (status === "en_route") return { label: "En service", next: "en_service" };
  if (status === "en_service") return { label: "Terminer", next: "terminee" };
  return null;
}

export function ChauffeurMissionsPanel({ active, missions, onMissionAction }: Props) {
  const meta = chauffeurPanelMeta.missions;
  const activeList = missions.filter((m) => !["terminee", "annulee"].includes(m.status));
  const history = missions.filter((m) => ["terminee", "annulee"].includes(m.status));

  return (
    <ChauffeurPanelShell
      active={active}
      id="ch-panel-missions"
      tag={meta.tag}
      title={meta.label}
      subtitle="Gérez chaque course avec précision : prise en charge, trajet et clôture."
    >
      <div className="ch-card" style={{ marginBottom: "1.25rem" }}>
        <div className="ch-card-head">
          <h3>En cours & à venir ({activeList.length})</h3>
        </div>
        <div className="ch-card-body">
          {activeList.length ? (
            <div className="ch-mission-list">
              {activeList.map((m) => {
                const action = nextAction(m.status);
                return (
                  <MissionCard
                    key={m.id}
                    mission={m}
                    actions={
                      action ? (
                        <button
                          type="button"
                          className="ch-btn ch-btn-gold ch-btn-sm"
                          style={{ marginTop: "0.5rem" }}
                          onClick={() => onMissionAction(m.id, action.next)}
                        >
                          {action.label}
                        </button>
                      ) : null
                    }
                  />
                );
              })}
            </div>
          ) : (
            <div className="ch-empty">
              <div className="ch-empty-icon">
                <i className="fas fa-champagne-glasses" />
              </div>
              <p>Aucune mission active. Consultez votre disponibilité.</p>
            </div>
          )}
        </div>
      </div>

      <div className="ch-card">
        <div className="ch-card-head">
          <h3>Historique ({history.length})</h3>
        </div>
        <div className="ch-card-body">
          {history.length ? (
            <div className="ch-mission-list">
              {history.map((m) => (
                <MissionCard key={m.id} mission={m} compact />
              ))}
            </div>
          ) : (
            <p style={{ color: "var(--ch-muted)", fontSize: "0.88rem" }}>Pas encore d&apos;historique.</p>
          )}
        </div>
      </div>
    </ChauffeurPanelShell>
  );
}



