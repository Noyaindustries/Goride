import type { AdminDashboardData } from "@/lib/admin/types";
import type { AdminPanel } from "../admin-data";
import { AdminAlertsList } from "../AdminAlertsList";
import { DEFAULT_CURRENCY } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { formatRelativeTime, occupancyBarClass, timelineDotClass } from "@/lib/admin/format-ops";

type DashboardOpsLiveProps = {
  data: AdminDashboardData | null;
  loading?: boolean;
  alertCount: number;
  occupancy: number;
  gaugeOffset: number;
};

export function DashboardGaugeCard({
  data,
  loading,
  occupancy,
  gaugeOffset,
}: Omit<DashboardOpsLiveProps, "alertCount">) {
  return (
    <div className="card card-lg">
      <div className="card-header">
        <div>
          <span className="card-title">Taux d&apos;occupation</span>
          <span className="card-sub">Flotte globale</span>
        </div>
      </div>
      <div className="gauge-wrap" style={{ padding: "1rem 0 0.5rem" }}>
        <svg width="140" height="80" viewBox="0 0 140 80">
          <path
            d="M10 75 A 60 60 0 0 1 130 75"
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M10 75 A 60 60 0 0 1 130 75"
            fill="none"
            stroke="url(#gaugeGradOps)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray="188.5"
            strokeDashoffset={loading ? 188.5 : gaugeOffset}
          />
          <defs>
            <linearGradient id="gaugeGradOps" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="var(--goride-gold-light)" />
            </linearGradient>
          </defs>
        </svg>
        <div style={{ marginTop: "-2rem" }}>
          <div className="gauge-num">{loading ? "—" : `${occupancy.toLocaleString("fr-FR")}%`}</div>
          <div className="gauge-sub">véhicules en location</div>
        </div>
      </div>
      <div style={{ paddingTop: "0.75rem", borderTop: "1px solid var(--border)" }}>
        {(data?.agencies ?? []).slice(0, 5).map((agency) => (
          <div className="prog-wrap" key={agency.id} style={{ marginBottom: "0.625rem" }}>
            <div className="prog-top">
              <span className="prog-label">{agency.name}</span>
              <span className="prog-val">{agency.occupancyRate}%</span>
            </div>
            <div className="prog-bar">
              <div
                className={`prog-fill ${occupancyBarClass(agency.occupancyRate)}`}
                style={{ width: `${agency.occupancyRate}%` }}
              />
            </div>
          </div>
        ))}
        {!data?.agencies.length && !loading ? (
          <p className="card-sub">Aucune agence enregistrée</p>
        ) : null}
      </div>
    </div>
  );
}

export function DashboardOpsLive({
  data,
  loading,
  alertCount,
  onNavigate,
}: Pick<DashboardOpsLiveProps, "data" | "loading" | "alertCount"> & {
  onNavigate?: (panel: AdminPanel) => void;
}) {
  return (
    <>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <span className="card-title">Alertes &amp; Notifications</span>
              <span className="card-sub">Requièrent une action</span>
            </div>
            <span className={`badge ${alertCount > 0 ? "danger" : "active"}`}>
              {alertCount} active{alertCount > 1 ? "s" : ""}
            </span>
          </div>
          <AdminAlertsList alerts={data?.alerts ?? []} loading={loading} onNavigate={onNavigate} />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <span className="card-title">Activité récente</span>
              <span className="card-sub">Dernières opérations</span>
            </div>
          </div>
          <div className="timeline">
            {!data?.timeline.length && !loading ? (
              <p className="card-sub">Aucune activité récente</p>
            ) : null}
            {data?.timeline.map((item) => (
              <div className="tl-item" key={item.id}>
                <div className={`tl-dot ${timelineDotClass(item.kind)}`} />
                <div>
                  <span className="tl-title">{item.title}</span>
                  <span className="tl-desc">{item.description}</span>
                  <span className="tl-time">{formatRelativeTime(item.at)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <span className="card-title">Performance par Agence</span>
            <span className="card-sub">
              {data?.operations.agencyCount ?? 0} agence(s) · multi-sites
            </span>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Agence</th>
                <th>Statut</th>
                <th>Véhicules</th>
                <th>Réservations</th>
                <th>Taux occupation</th>
                <th>Revenus</th>
                <th>Locations actives</th>
              </tr>
            </thead>
            <tbody>
              {!data?.agencies.length ? (
                <tr>
                  <td colSpan={7}>{loading ? "Chargement…" : "Aucune agence"}</td>
                </tr>
              ) : (
                data.agencies.map((agency) => (
                  <tr key={agency.id}>
                    <td className="bold">
                      {agency.name}
                      <div className="card-sub">{agency.city}</div>
                    </td>
                    <td>
                      <span className={`badge ${agency.isActive ? "active" : "inactive"}`}>
                        {agency.isActive ? "Opérationnelle" : "Inactive"}
                      </span>
                    </td>
                    <td>{agency.vehicleCount}</td>
                    <td>{agency.bookingsCount}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div className="prog-bar" style={{ width: 60 }}>
                          <div
                            className={`prog-fill ${occupancyBarClass(agency.occupancyRate)}`}
                            style={{ width: `${agency.occupancyRate}%` }}
                          />
                        </div>
                        <span style={{ fontSize: "0.75rem", color: "var(--blanc)" }}>
                          {agency.occupancyRate}%
                        </span>
                      </div>
                    </td>
                    <td className="bold" style={{ color: "var(--gold)" }}>
                      {data ? formatPrice(agency.revenue, DEFAULT_CURRENCY) : "—"}
                    </td>
                    <td>{agency.activeBookings}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

