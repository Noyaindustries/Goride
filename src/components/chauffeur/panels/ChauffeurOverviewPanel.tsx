"use client";

import Link from "next/link";
import { ChauffeurPanelShell } from "../ChauffeurPanelShell";
import { MissionCard } from "../MissionCard";
import type { ChauffeurDashboardPayload } from "@/lib/chauffeur/types";
import { formatPrice } from "@/lib/format";
import { chauffeurPanelMeta } from "../chauffeur-data";

type Props = {
  active: boolean;
  data: ChauffeurDashboardPayload | null;
  onMissionAction: (id: string, status: string) => void;
  onGoMissions: () => void;
};

export function ChauffeurOverviewPanel({ active, data, onMissionAction, onGoMissions }: Props) {
  const meta = chauffeurPanelMeta.overview;
  const p = data?.profile;
  const s = data?.stats;

  return (
    <ChauffeurPanelShell
      active={active}
      id="ch-panel-overview"
      tag={meta.tag}
      title={`Bienvenue, ${p?.name?.split(" ")[0] ?? "Chauffeur"}`}
      subtitle="Votre cockpit premium : missions du jour, performance et statut en un coup d'œil."
    >
      <div className="ch-kpi-grid">
        <div className="ch-kpi">
          <div className="ch-kpi-icon gold">
            <i className="fas fa-calendar-day" />
          </div>
          <div className="ch-kpi-value">{s?.todayMissions ?? "—"}</div>
          <p className="ch-kpi-label">Missions aujourd&apos;hui</p>
        </div>
        <div className="ch-kpi">
          <div className="ch-kpi-icon green">
            <i className="fas fa-wallet" />
          </div>
          <div className="ch-kpi-value">
            {s ? formatPrice(s.weekEarnings, "XOF") : "—"}
          </div>
          <p className="ch-kpi-label">Revenus cette semaine</p>
        </div>
        <div className="ch-kpi">
          <div className="ch-kpi-icon amber">
            <i className="fas fa-star" />
          </div>
          <div className="ch-kpi-value">{p?.rating?.toFixed(1) ?? "5.0"}</div>
          <p className="ch-kpi-label">Note moyenne</p>
        </div>
        <div className="ch-kpi">
          <div className="ch-kpi-icon blue">
            <i className="fas fa-chart-line" />
          </div>
          <div className="ch-kpi-value">{s?.completionRate ?? 100}%</div>
          <p className="ch-kpi-label">Taux de complétion</p>
        </div>
      </div>

      {data?.active ? (
        <section className="ch-hero-mission">
          <p className="ch-hero-mission-label">Mission en cours</p>
          <h2>{data.active.clientName}</h2>
          <p className="ch-mission-meta" style={{ marginBottom: 0 }}>
            <span>
              <i className="fas fa-car" /> {data.active.vehicleName}
            </span>
            <span>
              <i className="fas fa-location-dot" /> {data.active.pickupLabel}
            </span>
          </p>
          <div className="ch-hero-actions">
            {data.active.status === "assigned" ? (
              <button
                type="button"
                className="ch-btn ch-btn-gold"
                onClick={() => onMissionAction(data.active!.id, "en_route")}
              >
                Démarrer le trajet
              </button>
            ) : null}
            {data.active.status === "en_route" ? (
              <button
                type="button"
                className="ch-btn ch-btn-gold"
                onClick={() => onMissionAction(data.active!.id, "en_service")}
              >
                Client à bord
              </button>
            ) : null}
            {data.active.status === "en_service" ? (
              <button
                type="button"
                className="ch-btn ch-btn-gold"
                onClick={() => onMissionAction(data.active!.id, "terminee")}
              >
                Terminer la mission
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className="ch-grid-2">
        <div className="ch-card">
          <div className="ch-card-head">
            <h3>Prochaines missions</h3>
            <button type="button" className="ch-btn ch-btn-ghost ch-btn-sm" onClick={onGoMissions}>
              Tout voir
            </button>
          </div>
          <div className="ch-card-body">
            {data?.upcoming.length ? (
              <div className="ch-mission-list">
                {data.upcoming.slice(0, 4).map((m) => (
                  <MissionCard key={m.id} mission={m} compact />
                ))}
              </div>
            ) : (
              <div className="ch-empty">
                <div className="ch-empty-icon">
                  <i className="fas fa-route" />
                </div>
                <p>Aucune mission à venir. Passez en disponible pour recevoir des courses.</p>
              </div>
            )}
          </div>
        </div>

        <div className="ch-card">
          <div className="ch-card-head">
            <h3>Performances</h3>
          </div>
          <div className="ch-card-body">
            <ul style={{ listStyle: "none", display: "grid", gap: "0.85rem", fontSize: "0.88rem" }}>
              <li style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--ch-muted)" }}>Missions totales</span>
                <strong>{p?.totalMissions ?? 0}</strong>
              </li>
              <li style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--ch-muted)" }}>Gains cumulés</span>
                <strong style={{ color: "var(--ch-gold-bright)" }}>
                  {p ? formatPrice(p.totalEarnings, "XOF") : "—"}
                </strong>
              </li>
              <li style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--ch-muted)" }}>Expérience</span>
                <strong>{p?.yearsExperience ?? 0} ans</strong>
              </li>
              <li style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--ch-muted)" }}>Certification</span>
                <strong>{p?.verified ? "Vérifié ✓" : "En attente"}</strong>
              </li>
            </ul>
            <Link href="/nos-services/chauffeur-premium" className="ch-btn ch-btn-ghost" style={{ marginTop: "1.25rem", width: "100%" }}>
              Standards service premium
            </Link>
          </div>
        </div>
      </div>
    </ChauffeurPanelShell>
  );
}



