"use client";

import { ChauffeurPanelShell } from "../ChauffeurPanelShell";
import type { ChauffeurEarningsPayload } from "@/lib/chauffeur/types";
import { formatPrice, formatDate } from "@/lib/format";
import { chauffeurPanelMeta } from "../chauffeur-data";

type Props = {
  active: boolean;
  data: ChauffeurEarningsPayload | null;
};

export function ChauffeurEarningsPanel({ active, data }: Props) {
  const meta = chauffeurPanelMeta.earnings;
  const maxBar = Math.max(...(data?.byMonth.map((m) => m.amount) ?? [1]), 1);

  return (
    <ChauffeurPanelShell
      active={active}
      id="ch-panel-earnings"
      tag={meta.tag}
      title={meta.label}
      subtitle="Transparence totale sur vos gains, missions clôturées et versements."
    >
      <div className="ch-kpi-grid">
        <div className="ch-kpi">
          <div className="ch-kpi-icon gold">
            <i className="fas fa-sack-dollar" />
          </div>
          <div className="ch-kpi-value">{data ? formatPrice(data.totalEarnings, "XOF") : "—"}</div>
          <p className="ch-kpi-label">Total cumulé</p>
        </div>
        <div className="ch-kpi">
          <div className="ch-kpi-icon green">
            <i className="fas fa-calendar" />
          </div>
          <div className="ch-kpi-value">{data ? formatPrice(data.monthEarnings, "XOF") : "—"}</div>
          <p className="ch-kpi-label">Ce mois-ci</p>
        </div>
        <div className="ch-kpi">
          <div className="ch-kpi-icon amber">
            <i className="fas fa-hourglass-half" />
          </div>
          <div className="ch-kpi-value">{data ? formatPrice(data.pendingPayout, "XOF") : "—"}</div>
          <p className="ch-kpi-label">En attente de versement</p>
        </div>
        <div className="ch-kpi">
          <div className="ch-kpi-icon blue">
            <i className="fas fa-check-double" />
          </div>
          <div className="ch-kpi-value">{data?.completedMissions ?? 0}</div>
          <p className="ch-kpi-label">Missions terminées</p>
        </div>
      </div>

      <div className="ch-grid-2">
        <div className="ch-card">
          <div className="ch-card-head">
            <h3>Évolution mensuelle</h3>
          </div>
          <div className="ch-card-body">
            {data?.byMonth.length ? (
              <div className="ch-earn-bars">
                {data.byMonth.map((m) => (
                  <div key={m.month} className="ch-earn-bar-wrap">
                    <div
                      className="ch-earn-bar"
                      style={{ height: `${Math.max(8, (m.amount / maxBar) * 100)}%` }}
                      title={formatPrice(m.amount, "XOF")}
                    />
                    <span className="ch-earn-bar-label">{m.month.slice(5)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: "var(--ch-muted)", fontSize: "0.88rem" }}>Données insuffisantes pour le graphique.</p>
            )}
          </div>
        </div>

        <div className="ch-card">
          <div className="ch-card-head">
            <h3>Derniers versements</h3>
          </div>
          <div className="ch-card-body">
            {data?.recentPayouts.length ? (
              <ul style={{ listStyle: "none", display: "grid", gap: "0.65rem" }}>
                {data.recentPayouts.map((p) => (
                  <li
                    key={p.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "0.65rem 0",
                      borderBottom: "1px solid var(--ch-border-subtle)",
                      fontSize: "0.88rem",
                    }}
                  >
                    <span>
                      <strong>{p.label}</strong>
                      <br />
                      <span style={{ color: "var(--ch-muted2)", fontSize: "0.75rem" }}>
                        {formatDate(p.date)}
                      </span>
                    </span>
                    <span style={{ color: "var(--ch-gold-bright)", fontWeight: 700 }}>
                      {formatPrice(p.amount, "XOF")}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ color: "var(--ch-muted)", fontSize: "0.88rem" }}>Aucun versement enregistré.</p>
            )}
          </div>
        </div>
      </div>
    </ChauffeurPanelShell>
  );
}


