"use client";

import type { AdminFleetRow } from "../admin-types";
import { vehicleStatusBadgeClass } from "../admin-kpis";

const FLEET_STATUS_ORDER: { key: string; label: string }[] = [
  { key: "disponible", label: "Disponibles" },
  { key: "reserve", label: "Réservés" },
  { key: "en_location", label: "En location" },
  { key: "maintenance", label: "Maintenance" },
  { key: "hors_service", label: "Hors service" },
];

type OverviewFleetSnapshotProps = {
  fleet: AdminFleetRow[];
  occupancyRate?: number;
  onOpenFleet?: () => void;
};

export function OverviewFleetSnapshot({
  fleet,
  occupancyRate,
  onOpenFleet,
}: OverviewFleetSnapshotProps) {
  const total = fleet.length;
  const byStatus = FLEET_STATUS_ORDER.map(({ key, label }) => {
    const count = fleet.filter((v) => v.status === key).length;
    const pct = total > 0 ? Math.round((count / total) * 1000) / 10 : 0;
    return { key, label, count, pct };
  });

  const topMaintenance = fleet
    .filter((v) => v.status === "maintenance" || v.status === "hors_service")
    .slice(0, 4);

  return (
    <div className="card card-elevated">
      <div className="card-header">
        <div>
          <span className="card-title">État de la flotte</span>
          <span className="card-sub">
            {total} véhicule{total > 1 ? "s" : ""}
            {occupancyRate != null ? ` · occupation ${occupancyRate}%` : ""}
          </span>
        </div>
        {onOpenFleet ? (
          <button type="button" className="card-action" onClick={onOpenFleet}>
            Gérer
          </button>
        ) : null}
      </div>
      <div className="admin-fleet-snapshot">
        {byStatus.map((row) => (
          <div key={row.key} className="admin-fleet-snapshot-row">
            <div className="admin-fleet-snapshot-top">
              <span className="admin-fleet-snapshot-label">{row.label}</span>
              <span className="admin-fleet-snapshot-count">{row.count}</span>
            </div>
            <div className="prog-bar">
              <div
                className={`prog-fill ${row.key === "disponible" ? "green" : row.key === "maintenance" || row.key === "hors_service" ? "red" : "amber"}`}
                style={{ width: `${row.pct}%` }}
              />
            </div>
          </div>
        ))}
        {topMaintenance.length > 0 ? (
          <div className="admin-fleet-snapshot-list">
            <span className="card-sub">Indisponibles récents</span>
            <ul>
              {topMaintenance.map((v) => (
                <li key={v.id}>
                  <span className="bold">{v.label}</span>
                  <span className={`badge ${vehicleStatusBadgeClass(v.status)}`}>
                    {v.status.replace("_", " ")}
                  </span>
                  <span className="card-sub">{v.agencyCity}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
