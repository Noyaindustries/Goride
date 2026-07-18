"use client";

import { BrandName } from "@/components/brand/BrandName";

import type { ReactNode } from "react";
import type { ChauffeurOnlineStatus } from "@prisma/client";
import type { ChauffeurPanel } from "./chauffeur-data";
import { chauffeurPanelMeta } from "./chauffeur-data";

const ONLINE_LABELS: Record<ChauffeurOnlineStatus, string> = {
  offline: "Hors ligne",
  available: "Disponible",
  busy: "En mission",
  break: "Pause",
};

type Props = {
  activePanel: ChauffeurPanel;
  onPanelChange: (p: ChauffeurPanel) => void;
  onlineStatus: ChauffeurOnlineStatus;
  driverName: string;
};

const NAV: { panel: ChauffeurPanel; icon: ReactNode; label: string }[] = [
  {
    panel: "overview",
    label: chauffeurPanelMeta.overview.label,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="7" height="9" rx="1" />
        <rect x="14" y="3" width="7" height="5" rx="1" />
        <rect x="14" y="12" width="7" height="9" rx="1" />
        <rect x="3" y="16" width="7" height="5" rx="1" />
      </svg>
    ),
  },
  {
    panel: "missions",
    label: chauffeurPanelMeta.missions.label,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 2L2 7l10 5 10-5-10-5z" />
        <path d="M2 17l10 5 10-5M2 12l10 5 10-5" />
      </svg>
    ),
  },
  {
    panel: "planning",
    label: chauffeurPanelMeta.planning.label,
    icon: <i className="fas fa-calendar-days" style={{ width: 18, textAlign: "center" }} />,
  },
  {
    panel: "availability",
    label: chauffeurPanelMeta.availability.label,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </svg>
    ),
  },
  {
    panel: "earnings",
    label: chauffeurPanelMeta.earnings.label,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
  },
  {
    panel: "documents",
    label: chauffeurPanelMeta.documents.label,
    icon: <i className="fas fa-folder-open" style={{ width: 18, textAlign: "center" }} />,
  },
  {
    panel: "notifications",
    label: chauffeurPanelMeta.notifications.label,
    icon: <i className="fas fa-bell" style={{ width: 18, textAlign: "center" }} />,
  },
  {
    panel: "profile",
    label: chauffeurPanelMeta.profile.label,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    panel: "help",
    label: chauffeurPanelMeta.help.label,
    icon: <i className="fas fa-circle-question" style={{ width: 18, textAlign: "center" }} />,
  },
];

export function ChauffeurSidebar({ activePanel, onPanelChange, onlineStatus, driverName }: Props) {
  const dotClass =
    onlineStatus === "available"
      ? "available"
      : onlineStatus === "busy"
        ? "busy"
        : onlineStatus === "break"
          ? "break"
          : "";

  return (
    <aside className="ch-sidebar">
      <div className="ch-sidebar-brand">
        <div className="ch-sidebar-brand-inner">
          <div className="ch-logo-gem" aria-hidden>
            <i className="fas fa-user-tie" />
          </div>
          <div className="ch-brand-text">
            <BrandName as="h1" split className="app-brand-name app-brand-name--split" />
            <span>Chauffeur Premium</span>
          </div>
        </div>
      </div>

      <nav className="ch-nav" aria-label="Espace chauffeur">
        <span className="ch-nav-label">Navigation</span>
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
        <div className="ch-status-pill" title={driverName}>
          <span className={`ch-status-dot ${dotClass}`} aria-hidden />
          {ONLINE_LABELS[onlineStatus]}
        </div>
        <p style={{ marginTop: "0.65rem", fontSize: "0.72rem", color: "var(--ch-muted2)" }}>{driverName}</p>
      </footer>
    </aside>
  );
}


