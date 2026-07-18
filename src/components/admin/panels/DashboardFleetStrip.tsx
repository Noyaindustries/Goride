"use client";

import type { FleetStatusBreakdown } from "@/lib/admin/types";

const SEGMENTS: {
  key: keyof FleetStatusBreakdown;
  label: string;
  tone: string;
}[] = [
  { key: "disponible", label: "Disponibles", tone: "success" },
  { key: "reserve", label: "Réservés", tone: "info" },
  { key: "en_location", label: "En location", tone: "gold" },
  { key: "maintenance", label: "Maintenance", tone: "warning" },
  { key: "hors_service", label: "Hors service", tone: "danger" },
];

type DashboardFleetStripProps = {
  fleet: FleetStatusBreakdown | undefined;
  total: number;
  loading?: boolean;
  onOpenFleet?: () => void;
};

export function DashboardFleetStrip({
  fleet,
  total,
  loading,
  onOpenFleet,
}: DashboardFleetStripProps) {
  const safe = fleet ?? {
    disponible: 0,
    reserve: 0,
    en_location: 0,
    maintenance: 0,
    hors_service: 0,
  };

  return (
    <div className="card admin-dashboard-fleet">
      <FleetHeader total={total} loading={loading} onOpenFleet={onOpenFleet} />
      <FleetStatusBar fleet={safe} total={total} loading={loading} />
      <div className="admin-dashboard-fleet-legend">
        {SEGMENTS.map((seg) => {
          const count = safe[seg.key];
          const pct = total > 0 ? Math.round((count / total) * 1000) / 10 : 0;
          return (
            <button
              key={seg.key}
              type="button"
              className={`admin-dashboard-fleet-pill tone-${seg.tone}`}
              onClick={onOpenFleet}
              disabled={!onOpenFleet}
            >
              <span className="admin-dashboard-fleet-pill-label">{seg.label}</span>
              <strong>{loading ? "—" : count}</strong>
              <span className="admin-dashboard-fleet-pill-pct">
                {loading ? "" : `${pct}%`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function FleetHeader({
  total,
  loading,
  onOpenFleet,
}: {
  total: number;
  loading?: boolean;
  onOpenFleet?: () => void;
}) {
  return (
    <div className="card-header">
      <div>
        <span className="card-title">État de la flotte</span>
        <span className="card-sub">
          {loading ? "Chargement…" : `${total} véhicule(s) au parc`}
        </span>
      </div>
      {onOpenFleet ? (
        <button type="button" className="card-action" onClick={onOpenFleet}>
          Gérer la flotte
        </button>
      ) : null}
    </div>
  );
}

function FleetStatusBar({
  fleet,
  total,
  loading,
}: {
  fleet: FleetStatusBreakdown;
  total: number;
  loading?: boolean;
}) {
  if (loading || total === 0) {
    return <div className="admin-dashboard-fleet-bar admin-dashboard-fleet-bar--empty" />;
  }

  return (
    <div className="admin-dashboard-fleet-bar" role="img" aria-label="Répartition de la flotte">
      {SEGMENTS.map((seg) => {
        const count = fleet[seg.key];
        if (count <= 0) return null;
        const width = (count / total) * 100;
        return (
          <span
            key={seg.key}
            className={`admin-dashboard-fleet-seg tone-${seg.tone}`}
            style={{ width: `${width}%` }}
            title={`${seg.label} : ${count}`}
          />
        );
      })}
    </div>
  );
}
