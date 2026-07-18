import type { AdminMaintenanceData, RevisionTrackingRow } from "@/lib/admin/types";
import { formatDate } from "@/lib/format";

const WORK_ORDER_STATUSES = ["planned", "in_progress", "completed", "cancelled"] as const;

type MaintenanceOpsLiveProps = {
  data: AdminMaintenanceData | null;
  loading?: boolean;
  onPlanWorkOrder?: (vehicleId: string, title: string) => void;
  onAdjustStock?: (partId: string, quantity: number) => void;
  onWorkOrderStatusChange?: (id: string, status: string) => Promise<void>;
};

function urgencyLabel(row: RevisionTrackingRow) {
  if (row.urgency === "overdue" && row.kmOverdue != null) return `+${row.kmOverdue.toLocaleString("fr-FR")} km`;
  if (row.urgency === "soon" && row.nextServiceKm != null) return `Dans ${(row.nextServiceKm - row.mileage).toLocaleString("fr-FR")} km`;
  if (row.urgency === "immobilized") return "Immobilisé";
  return "À jour";
}

function urgencyColor(urgency: RevisionTrackingRow["urgency"]) {
  if (urgency === "overdue" || urgency === "immobilized") return "var(--danger)";
  if (urgency === "soon") return "var(--warning)";
  return "var(--success)";
}

export function MaintenanceOpsLive({
  data,
  loading,
  onPlanWorkOrder,
  onAdjustStock,
  onWorkOrderStatusChange,
}: MaintenanceOpsLiveProps) {
  const overdue = data?.overdueCount ?? 0;
  const lowStock = data?.lowStockCount ?? 0;

  return (
    <>
      <div className="grid-2-1">
        <div className="card card-lg">
          <div className="card-header">
            <div>
              <span className="card-title">Véhicules — Suivi maintenance</span>
              <span className="card-sub">Priorité et état de révision</span>
            </div>
            {overdue > 0 ? <span className="badge danger">{overdue} urgent(s)</span> : null}
          </div>
          {overdue > 0 ? (
            <div className="alert danger" style={{ marginBottom: "0.75rem" }}>
              <div>
                <div className="alert-title">{overdue} véhicule(s) en retard de révision</div>
                <div className="alert-desc">Immobilisation recommandée avant toute nouvelle location.</div>
              </div>
            </div>
          ) : null}
          <div>
            {!data?.revisionRows.length && !loading ? <p className="card-sub">Aucun véhicule</p> : null}
            {data?.revisionRows.slice(0, 12).map((row) => (
              <div className="vehicle-row" key={row.vehicleId}>
                <div className="vehicle-plate">{row.licensePlate}</div>
                <div className="vehicle-info">
                  <div className="vehicle-name">{row.label}</div>
                  <div className="vehicle-km">
                    {row.mileage.toLocaleString("fr-FR")} km
                    {row.lastServiceKm != null ? ` · Dernière révision: ${row.lastServiceKm.toLocaleString("fr-FR")} km` : ""}
                    {row.nextServiceKm != null ? ` · Prochaine: ${row.nextServiceKm.toLocaleString("fr-FR")} km` : ""}
                  </div>
                </div>
                <span className="vehicle-urgency" style={{ color: urgencyColor(row.urgency) }}>
                  {urgencyLabel(row)}
                </span>
                <button
                  type="button"
                  className={row.urgency === "overdue" || row.urgency === "immobilized" ? "btn btn-danger" : "btn btn-outline"}
                  style={{ fontSize: "0.6875rem", padding: "0.3rem 0.75rem" }}
                  onClick={() => onPlanWorkOrder?.(row.vehicleId, `Révision — ${row.label}`)}
                >
                  Planifier
                </button>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className="card">
            <div className="card-header">
              <div>
                <span className="card-title">Stock pièces détachées</span>
                <span className="card-sub">Niveaux critiques</span>
              </div>
              {lowStock > 0 ? <span className="badge warning">{lowStock} faible(s)</span> : null}
            </div>
            {(data?.parts ?? []).map((part) => (
              <div className="prog-wrap" key={part.id}>
                <div className="prog-top">
                  <span className="prog-label">{part.label}</span>
                  <span className="prog-val">
                    {part.quantity} / {part.minQuantity}
                    {onAdjustStock ? (
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ marginLeft: "0.5rem", fontSize: "0.625rem", padding: "0.15rem 0.4rem" }}
                        onClick={() => onAdjustStock(part.id, part.quantity + 1)}
                      >
                        +1
                      </button>
                    ) : null}
                  </span>
                </div>
                <div className="prog-bar">
                  <div
                    className={`prog-fill ${part.isLow ? "red" : part.levelPercent >= 60 ? "green" : "amber"}`}
                    style={{ width: `${part.levelPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="card" id="maintenance-schedule">
            <div className="card-header">
              <span className="card-title">Planning — 7 prochains jours</span>
            </div>
            <div className="timeline">
              {!data?.upcomingSchedule.length && !loading ? <p className="card-sub">Aucune intervention planifiée</p> : null}
              {data?.upcomingSchedule.map((wo) => (
                <div className="tl-item" key={wo.id}>
                  <div className="tl-dot warn" />
                  <div className="tl-content">
                    <span className="tl-title">{wo.title}</span>
                    <span className="tl-desc">
                      {wo.vehicleLabel} · {wo.supplierName ?? "Atelier interne"}
                    </span>
                    <span className="tl-time">{formatDate(wo.scheduledAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {data?.workOrders.length ? (
        <div className="card" style={{ marginBottom: "1rem" }}>
          <div className="card-header">
            <span className="card-title">Ordres de travail</span>
            <span className="card-sub">{data.workOrders.length} intervention(s)</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Intervention</th>
                  <th>Véhicule</th>
                  <th>Planifié</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {data.workOrders.slice(0, 15).map((wo) => (
                  <tr key={wo.id}>
                    <td className="bold">{wo.title}</td>
                    <td>
                      {wo.vehicleLabel}
                      <br />
                      <span className="text-xs">{wo.licensePlate}</span>
                    </td>
                    <td>{formatDate(wo.scheduledAt)}</td>
                    <td>
                      {onWorkOrderStatusChange ? (
                        <select
                          className="admin-select"
                          value={wo.status}
                          onChange={(e) => void onWorkOrderStatusChange(wo.id, e.target.value)}
                        >
                          {WORK_ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      ) : (
                        wo.status
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="card">
        <div className="card-header">
          <div>
            <span className="card-title">Gestion des fournisseurs</span>
            <span className="card-sub">Partenaires maintenance agréés</span>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fournisseur</th>
                <th>Spécialité</th>
                <th>Localisation</th>
                <th>Contrat</th>
                <th>Délai moyen</th>
                <th>Note</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {!data?.suppliers.length ? (
                <tr><td colSpan={7}>{loading ? "Chargement…" : "Aucun fournisseur"}</td></tr>
              ) : (
                data.suppliers.map((s) => (
                  <tr key={s.id}>
                    <td className="bold">{s.name}</td>
                    <td>{s.specialty}</td>
                    <td>{s.city}</td>
                    <td><span className="badge gold">{s.contractType}</span></td>
                    <td>{s.avgDelayHours}h</td>
                    <td style={{ color: "var(--gold)" }}>★ {s.rating.toFixed(1)}</td>
                    <td><span className={`badge ${s.isActive ? "active" : "inactive"}`}>{s.isActive ? "Actif" : "Inactif"}</span></td>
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
