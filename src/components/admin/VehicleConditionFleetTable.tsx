"use client";

import { useCallback, useEffect, useState } from "react";
import { formatMileage } from "@/lib/format";

type FleetConditionRow = {
  id: string;
  label: string;
  licensePlate: string;
  status: string;
  agencyCity: string;
  fuelLevel: number;
  fuelLive: boolean;
  mileage: number;
  cleanliness: string;
  openDamages: number;
  overdueReminders: number;
  nextServiceKm: number | null;
};

export function VehicleConditionFleetTable() {
  const [rows, setRows] = useState<FleetConditionRow[] | null>(null);

  const load = useCallback(async () => {
    try {
      let res = await fetch("/api/admin/fleet?view=conditions");
      if (!res.ok) {
        res = await fetch("/api/admin/fleet/conditions");
      }
      setRows(res.ok ? ((await res.json()) as FleetConditionRow[]) : []);
    } catch {
      setRows([]);
    }
  }, []);

  useEffect(() => {
    load();
    const id = window.setInterval(load, 20_000);
    return () => window.clearInterval(id);
  }, [load]);

  if (rows === null) {
    return <p className="card-sub">Chargement des états véhicules…</p>;
  }

  const urgent = rows.filter((r) => r.overdueReminders > 0 || r.openDamages > 0);

  return (
    <div className="card card-lg" style={{ marginBottom: "1.25rem" }}>
      <div className="card-header">
        <div>
          <span className="card-title">État des véhicules — temps réel</span>
          <span className="card-sub">
            Carburant/batterie, kilométrage, propreté, dommages et rappels maintenance
          </span>
        </div>
        {urgent.length > 0 ? (
          <span className="badge danger">{urgent.length} à traiter</span>
        ) : null}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Véhicule</th>
              <th>Énergie</th>
              <th>Km</th>
              <th>Propreté</th>
              <th>Dommages</th>
              <th>Rappels</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6}>Aucun véhicule</td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id}>
                  <td className="bold">
                    {r.label}
                    <br />
                    <span style={{ fontSize: "0.7rem", opacity: 0.7 }}>
                      {r.licensePlate} · {r.agencyCity}
                    </span>
                  </td>
                  <td>
                    {r.fuelLevel}%{r.fuelLive ? " live" : ""}
                  </td>
                  <td>{formatMileage(r.mileage)}</td>
                  <td className="capitalize">{r.cleanliness.replace("_", " ")}</td>
                  <td>{r.openDamages > 0 ? <span className="badge danger">{r.openDamages}</span> : "—"}</td>
                  <td>
                    {r.overdueReminders > 0 ? (
                      <span className="badge danger">{r.overdueReminders} en retard</span>
                    ) : (
                      "OK"
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
