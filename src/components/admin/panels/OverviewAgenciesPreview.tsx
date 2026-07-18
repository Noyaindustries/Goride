"use client";

import type { AgencyPerformanceRow } from "@/lib/admin/types";
import { DEFAULT_CURRENCY } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { occupancyBarClass } from "@/lib/admin/format-ops";

type OverviewAgenciesPreviewProps = {
  agencies: AgencyPerformanceRow[];
  loading?: boolean;
  onOpenDashboard?: () => void;
};

export function OverviewAgenciesPreview({
  agencies,
  loading,
  onOpenDashboard,
}: OverviewAgenciesPreviewProps) {
  const top = agencies.slice(0, 5);

  return (
    <div className="card card-elevated admin-overview-agencies">
      <div className="card-header">
        <div>
          <span className="card-title">Performance par ville</span>
          <span className="card-sub">
            {agencies.length} point{agencies.length > 1 ? "s" : ""} de service · top CA
          </span>
        </div>
        {onOpenDashboard ? (
          <button type="button" className="card-action" onClick={onOpenDashboard}>
            Dashboard détaillé
          </button>
        ) : null}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Ville</th>
              <th>Véhicules</th>
              <th>Réservations</th>
              <th>Occupation</th>
              <th>CA période</th>
              <th>Actives</th>
            </tr>
          </thead>
          <tbody>
            {!top.length ? (
              <tr>
                <td colSpan={6}>{loading ? "Chargement…" : "Aucune donnée"}</td>
              </tr>
            ) : (
              top.map((agency) => (
                <tr key={agency.id}>
                  <td className="bold">
                    {agency.city}
                    <span className="card-sub">{agency.name}</span>
                  </td>
                  <td>{agency.vehicleCount}</td>
                  <td>{agency.bookingsCount}</td>
                  <td>
                    <div className="admin-overview-occ-cell">
                      <div className="prog-bar" style={{ width: 72 }}>
                        <div
                          className={`prog-fill ${occupancyBarClass(agency.occupancyRate)}`}
                          style={{ width: `${agency.occupancyRate}%` }}
                        />
                      </div>
                      <span>{agency.occupancyRate}%</span>
                    </div>
                  </td>
                  <td className="bold" style={{ color: "var(--gold)" }}>
                    {formatPrice(agency.revenue, DEFAULT_CURRENCY)}
                  </td>
                  <td>{agency.activeBookings}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
