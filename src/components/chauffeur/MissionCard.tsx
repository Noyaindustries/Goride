import type { ReactNode } from "react";
import type { ChauffeurMissionRow } from "@/lib/chauffeur/types";
import { formatPrice } from "@/lib/format";

const STATUS_LABELS: Record<string, string> = {
  assigned: "Assignée",
  en_route: "En route",
  en_service: "En service",
  terminee: "Terminée",
  annulee: "Annulée",
};

type MissionCardProps = {
  mission: ChauffeurMissionRow;
  actions?: ReactNode;
  compact?: boolean;
};

export function MissionCard({ mission, actions, compact }: MissionCardProps) {
  const start = new Date(mission.scheduledStart);
  const timeStr = start.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const dateStr = start.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

  return (
    <article className="ch-mission">
      <div className="ch-mission-time">
        <strong>{timeStr}</strong>
        <span>{dateStr}</span>
      </div>
      <div className="ch-mission-info">
        <h4>{mission.clientName}</h4>
        <div className="ch-mission-meta">
          <span>
            <i className="fas fa-car" aria-hidden /> {mission.vehicleName}
          </span>
          <span>
            <i className="fas fa-location-dot" aria-hidden /> {mission.pickupLabel}
          </span>
          {!compact && mission.destinationLabel !== "—" ? (
            <span>
              <i className="fas fa-flag-checkered" aria-hidden /> {mission.destinationLabel}
            </span>
          ) : null}
        </div>
      </div>
      <div className="ch-mission-side">
        <div className="ch-mission-earnings">{formatPrice(mission.earnings, mission.currency)}</div>
        <span className={`ch-badge ${mission.status}`}>{STATUS_LABELS[mission.status] ?? mission.status}</span>
        {actions}
      </div>
    </article>
  );
}


