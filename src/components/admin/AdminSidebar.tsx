"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandName } from "@/components/brand/BrandName";
import { useAuth } from "@/components/providers/AuthProvider";
import type { ReactNode } from "react";
import type { AdminPanel } from "./admin-data";

type AdminSidebarProps = {
  activePanel: AdminPanel;
  onPanelChange: (panel: AdminPanel) => void;
  pendingBookings: number;
  inboxAttention: number;
  hrPending: number;
  maintenanceVehicles: number;
};

function getInitials(firstName?: string | null, lastName?: string | null): string {
  const a = firstName?.trim().charAt(0) ?? "";
  const b = lastName?.trim().charAt(0) ?? "";
  const initials = `${a}${b}`.toUpperCase();
  return initials || "GR";
}

type NavItemProps = {
  panel: AdminPanel;
  activePanel: AdminPanel;
  onPanelChange: (panel: AdminPanel) => void;
  children: ReactNode;
  badge?: number;
  badgeWarn?: boolean;
};

function NavItem({
  panel,
  activePanel,
  onPanelChange,
  children,
  badge,
  badgeWarn,
}: NavItemProps) {
  return (
    <div
      className={`nav-item${activePanel === panel ? " active" : ""}`}
      data-panel={panel}
      role="button"
      tabIndex={0}
      onClick={() => onPanelChange(panel)}
      onKeyDown={(e) => e.key === "Enter" && onPanelChange(panel)}
    >
      {children}
      {badge != null && badge > 0 ? (
        <span className={`nav-badge${badgeWarn ? " warn" : ""}`}>{badge}</span>
      ) : null}
    </div>
  );
}

export function AdminSidebar({
  activePanel,
  onPanelChange,
  pendingBookings,
  inboxAttention,
  hrPending,
  maintenanceVehicles,
}: AdminSidebarProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const displayName = user?.name || "Administrateur";
  const initials = getInitials(user?.name?.split(" ")[0], user?.name?.split(" ").slice(1).join(" "));

  async function handleLogout() {
    await logout();
    router.push("/");
    router.refresh();
  }

  return (
    <aside className="sidebar">
      <Link href="/" className="sidebar-logo" title="Retour à l'accueil du site">
        <div className="logo-mark">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
        </div>
        <BrandName split className="logo-text app-brand-name app-brand-name--split" />
        <span className="logo-badge">Admin</span>
      </Link>

      <div className="sidebar-section">
        <div className="sidebar-section-label">Principal</div>
        <NavItem panel="overview" activePanel={activePanel} onPanelChange={onPanelChange}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="14" y="14" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
          </svg>
          Vue d&apos;ensemble
        </NavItem>
        <NavItem
          panel="bookings"
          activePanel={activePanel}
          onPanelChange={onPanelChange}
          badge={pendingBookings}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          Réservations
        </NavItem>
        <NavItem
          panel="inbox"
          activePanel={activePanel}
          onPanelChange={onPanelChange}
          badge={inboxAttention}
          badgeWarn
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
            <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
          </svg>
          Boîte de réception
        </NavItem>
        <NavItem
          panel="hr"
          activePanel={activePanel}
          onPanelChange={onPanelChange}
          badge={hrPending}
          badgeWarn
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
            <path d="M16 3h5v5M21 3l-7 7" />
          </svg>
          RH · Chauffeurs
        </NavItem>
        <NavItem panel="fleet" activePanel={activePanel} onPanelChange={onPanelChange}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2z" />
            <circle cx="7" cy="17" r="2" />
            <circle cx="17" cy="17" r="2" />
          </svg>
          Flotte
        </NavItem>
        <NavItem panel="clients" activePanel={activePanel} onPanelChange={onPanelChange}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          Clients
        </NavItem>
        <NavItem panel="marketplace" activePanel={activePanel} onPanelChange={onPanelChange}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 3v18h18" />
            <path d="M7 15l4-4 3 3 5-7" />
            <circle cx="7" cy="15" r="1" />
            <circle cx="11" cy="11" r="1" />
            <circle cx="14" cy="14" r="1" />
            <circle cx="19" cy="7" r="1" />
          </svg>
          Marketplace
        </NavItem>
      </div>

      <div className="sidebar-divider" />

      <div className="sidebar-section">
        <div className="sidebar-section-label">Administration</div>
        <NavItem panel="dashboard" activePanel={activePanel} onPanelChange={onPanelChange}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
          </svg>
          Dashboard Admin
        </NavItem>
        <NavItem panel="promotions" activePanel={activePanel} onPanelChange={onPanelChange}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
            <line x1="7" y1="7" x2="7.01" y2="7" />
          </svg>
          Promotions
        </NavItem>
        <NavItem panel="finance" activePanel={activePanel} onPanelChange={onPanelChange}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="1" x2="12" y2="23" />
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          </svg>
          Gestion Financière
        </NavItem>
        <NavItem
          panel="maintenance"
          activePanel={activePanel}
          onPanelChange={onPanelChange}
          badge={maintenanceVehicles}
          badgeWarn
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
          Maintenance
        </NavItem>
      </div>

      <div className="sidebar-divider" />

      <div className="sidebar-section">
        <div className="sidebar-section-label">Paramètres</div>
        <NavItem panel="settings" activePanel={activePanel} onPanelChange={onPanelChange}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.07 4.93l-1.41 1.41M4.93 4.93l1.41 1.41M19.07 19.07l-1.41-1.41M4.93 19.07l1.41 1.41M1 12h2M21 12h2M12 1v2M12 21v2" />
          </svg>
          Paramètres
        </NavItem>
        <NavItem panel="identity" activePanel={activePanel} onPanelChange={onPanelChange}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
          </svg>
          Identité KYC
        </NavItem>
        <NavItem panel="security" activePanel={activePanel} onPanelChange={onPanelChange}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          Sécurité &amp; Accès
        </NavItem>
      </div>

      <div className="sidebar-footer">
        <div className="user-row">
          <div className="user-avatar">{initials}</div>
          <div>
            <span className="user-name">{displayName}</span>
            <span className="user-role">Super Administrateur</span>
          </div>
        </div>
        <div className="sidebar-footer-actions">
          <Link href="/" className="sidebar-footer-link">
            <i className="fas fa-house" aria-hidden />
            Page d&apos;accueil
          </Link>
          <button type="button" className="sidebar-footer-link sidebar-footer-link--danger" onClick={() => void handleLogout()}>
            <i className="fas fa-right-from-bracket" aria-hidden />
            Déconnexion
          </button>
        </div>
      </div>
    </aside>
  );
}
