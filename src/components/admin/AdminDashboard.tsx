"use client";

import { useEffect, useState } from "react";
import { formatPrice, formatStatus } from "@/lib/format";

type Stats = {
  totalVehicles: number;
  availableVehicles: number;
  activeRentals: number;
  pendingBookings: number;
  totalRevenue: number;
  currency: string;
};

type BookingRow = {
  id: string;
  customerName: string;
  vehicleLabel: string;
  status: string;
  totalPrice: number;
  currency: string;
};

type FleetRow = {
  id: string;
  label: string;
  category: string;
  status: string;
  agencyCity: string;
  pricePerDay: number;
  currency: string;
};

const KPI_META = [
  { key: "totalVehicles", label: "Véhicules", icon: "fa-car-side", tone: "gold" },
  { key: "availableVehicles", label: "Disponibles", icon: "fa-circle-check", tone: "success" },
  { key: "activeRentals", label: "Locations actives", icon: "fa-key", tone: "info" },
  { key: "pendingBookings", label: "En attente", icon: "fa-clock", tone: "warning" },
  { key: "totalRevenue", label: "Revenus", icon: "fa-coins", tone: "gold", isPrice: true },
] as const;

export function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null | undefined>(undefined);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [fleet, setFleet] = useState<FleetRow[]>([]);

  useEffect(() => {
    void fetch("/api/admin/stats").then(async (r) =>
      setStats(r.ok ? await r.json() : null),
    );
    void fetch("/api/admin/bookings").then(async (r) =>
      setBookings(r.ok ? await r.json() : []),
    );
    void fetch("/api/admin/fleet").then(async (r) =>
      setFleet(r.ok ? await r.json() : []),
    );
  }, []);

  if (stats === undefined) {
    return (
      <div className="space-y-4 p-4">
        <div className="gr-skeleton h-28" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="gr-skeleton h-24" />
          ))}
        </div>
      </div>
    );
  }

  if (stats === null) {
    return (
      <div className="gr-empty m-4">
        <span className="gr-empty__icon" aria-hidden>
          <i className="fas fa-lock" />
        </span>
        <p className="gr-empty__title">Accès administrateur requis</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-4">
      <header className="gr-page-head">
        <h1>Tableau de bord</h1>
        <p>Vue synthétique de la flotte, des réservations et des revenus.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {KPI_META.map((meta, index) => {
          const raw = stats[meta.key as keyof Stats];
          const value =
            "isPrice" in meta && meta.isPrice
              ? formatPrice(stats.totalRevenue, stats.currency)
              : String(raw);
          return (
            <div
              key={meta.key}
              className={`gr-card gr-card--pad gr-card--interactive border-l-4 border-l-amber-500`}
              style={{ ["--kpi-index" as string]: String(index) }}
            >
              <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                <i className={`fas ${meta.icon} mr-1 text-amber-600`} aria-hidden />
                {meta.label}
              </p>
              <p className="mt-2 text-2xl font-bold text-zinc-900">{value}</p>
            </div>
          );
        })}
      </div>

      <section>
        <h2 className="section-title text-xl">Réservations récentes</h2>
        <div className="gr-table-wrap mt-4">
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Véhicule</th>
                <th>Statut</th>
                <th>Montant</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td>{b.customerName}</td>
                  <td>{b.vehicleLabel}</td>
                  <td>{formatStatus(b.status)}</td>
                  <td className="font-semibold text-amber-800">
                    {formatPrice(b.totalPrice, b.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="section-title text-xl">Flotte</h2>
        <div className="gr-table-wrap mt-4">
          <table>
            <thead>
              <tr>
                <th>Véhicule</th>
                <th>Catégorie</th>
                <th>Agence</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {fleet.map((v) => (
                <tr key={v.id}>
                  <td className="font-medium">{v.label}</td>
                  <td className="capitalize">{v.category}</td>
                  <td>{v.agencyCity}</td>
                  <td className="capitalize">{v.status.replace("_", " ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
