"use client";

import { useEffect, useState } from "react";
import type { AdminHrChauffeurRow, AdminHrPendingBooking } from "@/lib/admin/hr-data";
import { bookingStatusBadgeClass } from "../admin-kpis";
import { formatBookingStatus, formatDateTime } from "@/lib/format";
import { MISSION_TYPE_LABELS, suggestChauffeurId } from "@/lib/admin/hr-panel-data";
import { notifyApiResponse } from "@/lib/action-feedback";

type HrPendingTableProps = {
  rows: AdminHrPendingBooking[];
  chauffeurs: AdminHrChauffeurRow[];
  onAssigned: () => void;
};

function PendingRow({
  row,
  chauffeurs,
  onAssigned,
}: {
  row: AdminHrPendingBooking;
  chauffeurs: AdminHrChauffeurRow[];
  onAssigned: () => void;
}) {
  const [chauffeurId, setChauffeurId] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const suggested = suggestChauffeurId(chauffeurs, row);
    if (suggested) setChauffeurId(suggested);
  }, [chauffeurs, row]);

  async function handleAssign() {
    if (!chauffeurId) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/hr/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: row.id, chauffeurId }),
      });
      if (await notifyApiResponse(res, { successMessage: "Chauffeur assigné à la course." })) {
        onAssigned();
      }
    } finally {
      setLoading(false);
    }
  }

  const req = row.chauffeurRequest;

  return (
    <tr className="admin-row-highlight">
      <td>
        <strong>{row.clientName}</strong>
        <span className="admin-table-sub">{row.clientEmail}</span>
      </td>
      <td>
        {row.vehicleLabel}
        <span className="admin-table-sub">{row.agencyName}</span>
      </td>
      <td>
        {formatDateTime(row.startDate)}
        <span className="admin-table-sub">→ {formatDateTime(row.endDate)}</span>
      </td>
      <td>
        {req ? (
          <span className="admin-hr-mission-tag">
            {MISSION_TYPE_LABELS[req.missionType] ?? req.missionType}
            {req.pickupDetail ? ` · ${req.pickupDetail}` : ""}
          </span>
        ) : (
          <span className="admin-table-muted">Chauffeur GoRide</span>
        )}
      </td>
      <td>
        <span className={`badge ${bookingStatusBadgeClass(row.status)}`}>
          {formatBookingStatus(row.status)}
        </span>
      </td>
      <td className="admin-hr-assign-cell">
        <select
          className="admin-select"
          value={chauffeurId}
          disabled={loading || chauffeurs.length === 0}
          onChange={(e) => setChauffeurId(e.target.value)}
        >
          <option value="">Choisir un chauffeur</option>
          {chauffeurs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.onlineStatus === "available" ? " · disponible" : ""}
              {c.activeMissions > 0 ? ` (${c.activeMissions} mission(s))` : ""}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={!chauffeurId || loading}
          onClick={() => void handleAssign()}
        >
          {loading ? "…" : "Assigner"}
        </button>
      </td>
    </tr>
  );
}

export function HrPendingTable({ rows, chauffeurs, onAssigned }: HrPendingTableProps) {
  if (!rows.length) {
    return <p className="card-sub admin-bookings-empty">Aucune course en attente d&apos;assignation.</p>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Client</th>
            <th>Véhicule</th>
            <th>Dates</th>
            <th>Prestation</th>
            <th>Statut</th>
            <th>Assignation</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <PendingRow key={row.id} row={row} chauffeurs={chauffeurs} onAssigned={onAssigned} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
