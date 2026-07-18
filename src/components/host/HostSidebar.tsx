"use client";

import type { ReactNode } from "react";
import { BrandName } from "@/components/brand/BrandName";
import { hostPanelMeta, type HostPanel } from "./host-data";

const NAV: { panel: HostPanel; icon: ReactNode; label: string }[] = [
  {
    panel: "overview",
    label: hostPanelMeta.overview.label,
    icon: <i className="fas fa-gauge-high" style={{ width: 18, textAlign: "center" }} />,
  },
  {
    panel: "vehicles",
    label: hostPanelMeta.vehicles.label,
    icon: <i className="fas fa-car-side" style={{ width: 18, textAlign: "center" }} />,
  },
  {
    panel: "publish",
    label: hostPanelMeta.publish.label,
    icon: <i className="fas fa-cloud-arrow-up" style={{ width: 18, textAlign: "center" }} />,
  },
  {
    panel: "bookings",
    label: hostPanelMeta.bookings.label,
    icon: <i className="fas fa-calendar-check" style={{ width: 18, textAlign: "center" }} />,
  },
  {
    panel: "earnings",
    label: hostPanelMeta.earnings.label,
    icon: <i className="fas fa-wallet" style={{ width: 18, textAlign: "center" }} />,
  },
  {
    panel: "profile",
    label: hostPanelMeta.profile.label,
    icon: <i className="fas fa-user" style={{ width: 18, textAlign: "center" }} />,
  },
];

export function HostSidebar({
  activePanel,
  onPanelChange,
  userName,
}: {
  activePanel: HostPanel;
  onPanelChange: (p: HostPanel) => void;
  userName: string;
}) {
  return (
    <aside className="ch-sidebar">
      <div className="ch-sidebar-brand">
        <div className="ch-sidebar-brand-inner">
          <div className="ch-logo-gem host-logo-gem" aria-hidden>
            <i className="fas fa-car" />
          </div>
          <div className="ch-brand-text">
            <BrandName as="h1" split className="app-brand-name app-brand-name--split" />
            <span>Espace Hôte</span>
          </div>
        </div>
      </div>

      <nav className="ch-nav" aria-label="Espace hôte">
        <span className="ch-nav-label">Menu</span>
        {NAV.map((item) => (
          <button
            key={item.panel}
            type="button"
            className={`ch-nav-item${activePanel === item.panel ? " active" : ""}`}
            onClick={() => onPanelChange(item.panel)}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      <footer className="ch-sidebar-footer">
        <p style={{ fontSize: "0.72rem", color: "var(--ch-muted2)" }}>{userName}</p>
      </footer>
    </aside>
  );
}

