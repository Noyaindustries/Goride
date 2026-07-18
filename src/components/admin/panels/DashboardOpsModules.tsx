"use client";

import type { AdminDashboardData } from "@/lib/admin/types";
import type { AdminPanel } from "../admin-data";
import { DEFAULT_CURRENCY } from "@/lib/currency";
import { formatPrice } from "@/lib/format";

type ModuleCard = {
  id: string;
  panel: AdminPanel;
  label: string;
  value: string;
  hint: string;
  icon: string;
  tone: "gold" | "warning" | "danger" | "success" | "info";
};

type DashboardOpsModulesProps = {
  data: AdminDashboardData | null;
  loading?: boolean;
  inboxAttention?: number;
  hrPending?: number;
  onNavigate: (panel: AdminPanel) => void;
};

export function DashboardOpsModules({
  data,
  loading,
  inboxAttention = 0,
  hrPending = 0,
  onNavigate,
}: DashboardOpsModulesProps) {
  const ops = data?.operations;

  const cards: ModuleCard[] = [
    {
      id: "pending",
      panel: "bookings",
      label: "Réservations à valider",
      value: loading ? "—" : String(ops?.pendingBookings ?? 0),
      hint: "Avant paiement client",
      icon: "fa-clock",
      tone: (ops?.pendingBookings ?? 0) > 0 ? "warning" : "success",
    },
    {
      id: "revenue",
      panel: "finance",
      label: "CA période",
      value: loading ? "—" : formatPrice(ops?.periodRevenue ?? 0, DEFAULT_CURRENCY),
      hint: `${ops?.periodBookings ?? 0} réservation(s)`,
      icon: "fa-coins",
      tone: "gold",
    },
    {
      id: "active",
      panel: "bookings",
      label: "Locations actives",
      value: loading ? "—" : String(ops?.activeRentals ?? 0),
      hint: `Occupation ${ops?.occupancyRate ?? 0}%`,
      icon: "fa-key",
      tone: "info",
    },
    {
      id: "maintenance",
      panel: "maintenance",
      label: "Maintenance",
      value: loading ? "—" : String(ops?.maintenanceVehicles ?? 0),
      hint: "Véhicules indisponibles",
      icon: "fa-screwdriver-wrench",
      tone: (ops?.maintenanceVehicles ?? 0) > 0 ? "danger" : "success",
    },
    {
      id: "inbox",
      panel: "inbox",
      label: "Boîte de réception",
      value: loading ? "—" : String(inboxAttention),
      hint: "Messages & demandes",
      icon: "fa-inbox",
      tone: inboxAttention > 0 ? "warning" : "success",
    },
    {
      id: "hr",
      panel: "hr",
      label: "Chauffeurs à assigner",
      value: loading ? "—" : String(hrPending),
      hint: "Missions en attente",
      icon: "fa-user-tie",
      tone: hrPending > 0 ? "warning" : "success",
    },
  ];

  return (
    <div className="admin-module-grid admin-dashboard-modules">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            className={`admin-module-card tone-${card.tone}`}
            onClick={() => onNavigate(card.panel)}
            aria-label={`${card.label} — ouvrir`}
          >
            <span className="admin-module-glow" aria-hidden />
            <div className="admin-module-head">
              <span className="admin-module-icon" aria-hidden>
                <i className={`fas ${card.icon}`} />
              </span>
              <span className="admin-module-arrow" aria-hidden>
                <i className="fas fa-arrow-up-right-from-square" />
              </span>
            </div>
            <div className="admin-module-value">{card.value}</div>
            <div className="admin-module-label">{card.label}</div>
            <div className="admin-module-hint">{card.hint}</div>
          </button>
        ))}
    </div>
  );
}
