"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import type { AdminAlert } from "@/lib/admin/types";
import { alertHrefToPanel } from "@/lib/admin/alert-navigation";
import { alertSeverityClass } from "@/lib/admin/format-ops";
import type { AdminPanel } from "./admin-data";

export type AdminPeriod = "today" | "week" | "month";

type AdminTopbarProps = {
  breadcrumb: string;
  period: AdminPeriod;
  onPeriodChange: (period: AdminPeriod) => void;
  onMenuToggle?: () => void;
  menuOpen?: boolean;
  notifications?: AdminAlert[];
  notificationsLoading?: boolean;
  onNotificationNavigate?: (panel: AdminPanel) => void;
};

const periods: { id: AdminPeriod; label: string }[] = [
  { id: "today", label: "Aujourd'hui" },
  { id: "week", label: "7 jours" },
  { id: "month", label: "30 jours" },
];

export function AdminTopbar({
  breadcrumb,
  period,
  onPeriodChange,
  onMenuToggle,
  menuOpen = false,
  notifications = [],
  notificationsLoading = false,
  onNotificationNavigate,
}: AdminTopbarProps) {
  const { logout } = useAuth();
  const router = useRouter();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const visibleNotifications = useMemo(() => notifications.slice(0, 8), [notifications]);
  const actionableCount = notifications.filter((item) => item.severity !== "success").length;

  useEffect(() => {
    if (!notificationsOpen) return;
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target as Node;
      if (notificationsRef.current?.contains(target)) return;
      setNotificationsOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [notificationsOpen]);

  async function handleLogout() {
    await logout();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="topbar">
      <div className="flex min-w-0 items-center gap-2">
        {onMenuToggle ? (
          <button
            type="button"
            className="topbar-menu-btn"
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={onMenuToggle}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {menuOpen ? (
                <path d="M18 6L6 18M6 6l12 12" />
              ) : (
                <path d="M3 6h18M3 12h18M3 18h18" />
              )}
            </svg>
          </button>
        ) : null}
        <div className="min-w-0">
          <div className="topbar-breadcrumb">
            <span>Administration</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
            <span className="truncate">{breadcrumb}</span>
          </div>
        </div>
      </div>

      <div className="topbar-actions">
        <div className="status-pill">Système opérationnel</div>

        <div className="tab-group">
          {periods.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`tab-btn${period === p.id ? " active" : ""}`}
              onClick={() => onPeriodChange(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="admin-notification" ref={notificationsRef}>
          <button
            type="button"
            className={`topbar-btn admin-notification__trigger${notificationsOpen ? " active" : ""}`}
            aria-label={`Notifications admin (${actionableCount})`}
            aria-haspopup="dialog"
            onClick={() => setNotificationsOpen((open) => !open)}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {actionableCount > 0 ? (
              <span className="admin-notification__count">{actionableCount > 9 ? "9+" : actionableCount}</span>
            ) : null}
          </button>
          {notificationsOpen ? (
            <div className="admin-notification__panel" role="dialog" aria-label="Notifications admin">
              <div className="admin-notification__header">
                <div>
                  <strong>Notifications</strong>
                  <span>{actionableCount} action{actionableCount > 1 ? "s" : ""} à traiter</span>
                </div>
                <button type="button" onClick={() => setNotificationsOpen(false)}>
                  Fermer
                </button>
              </div>
              <div className="admin-notification__list">
                {notificationsLoading ? (
                  <p className="admin-notification__empty">Chargement des alertes…</p>
                ) : visibleNotifications.length > 0 ? (
                  visibleNotifications.map((item) => {
                    const panel = alertHrefToPanel(item.href);
                    const clickable = Boolean(panel && onNotificationNavigate);
                    const content = (
                      <>
                        <span className={`admin-notification__icon ${alertSeverityClass(item.severity)}`}>
                          <i className="fas fa-bell" aria-hidden />
                        </span>
                        <span className="admin-notification__body">
                          <strong>{item.title}</strong>
                          <small>{item.description}</small>
                        </span>
                      </>
                    );

                    return clickable ? (
                      <button
                        key={item.id}
                        type="button"
                        className="admin-notification__item"
                        onClick={() => {
                          setNotificationsOpen(false);
                          onNotificationNavigate!(panel!);
                        }}
                      >
                        {content}
                      </button>
                    ) : (
                      <div className="admin-notification__item" key={item.id}>
                        {content}
                      </div>
                    );
                  })
                ) : (
                  <p className="admin-notification__empty">Aucune notification active.</p>
                )}
              </div>
            </div>
          ) : null}
        </div>
        <div className="topbar-btn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
        </div>
        <Link href="/" className="admin-topbar-link">
          <i className="fas fa-house" aria-hidden />
          Accueil
        </Link>
        <button type="button" className="admin-topbar-link admin-topbar-link--danger" onClick={() => void handleLogout()}>
          <i className="fas fa-right-from-bracket" aria-hidden />
          Déconnexion
        </button>
      </div>
    </div>
  );
}
