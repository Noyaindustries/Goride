"use client";

import type { AdminAlert } from "@/lib/admin/types";
import type { AdminPanel } from "./admin-data";
import { alertHrefToPanel } from "@/lib/admin/alert-navigation";
import { alertSeverityClass } from "@/lib/admin/format-ops";

type AdminAlertsListProps = {
  alerts: AdminAlert[];
  loading?: boolean;
  emptyMessage?: string;
  rich?: boolean;
  limit?: number;
  onNavigate?: (panel: AdminPanel) => void;
};

export function AdminAlertsList({
  alerts,
  loading,
  emptyMessage = "Aucune alerte en cours",
  rich = false,
  limit,
  onNavigate,
}: AdminAlertsListProps) {
  const items = limit != null ? alerts.slice(0, limit) : alerts;

  if (!items.length && !loading) {
    return (
      <p className="card-sub" style={{ padding: rich ? undefined : "0 0 0.75rem" }}>
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className={rich ? "alert-list" : undefined}>
      {items.map((alert) => {
        const panel = alertHrefToPanel(alert.href);
        const clickable = Boolean(onNavigate && panel);
        const className = rich
          ? `alert alert-rich ${alertSeverityClass(alert.severity)}${clickable ? " alert-clickable" : ""}`
          : `alert ${alertSeverityClass(alert.severity)}${clickable ? " alert-clickable" : ""}`;

        const content = rich ? (
          <>
            <span className="alert-icon" aria-hidden>
              <i className="fas fa-bell" />
            </span>
            <div>
              <div className="alert-title">{alert.title}</div>
              <div className="alert-desc">{alert.description}</div>
            </div>
          </>
        ) : (
          <div>
            <div className="alert-title">{alert.title}</div>
            <div className="alert-desc">{alert.description}</div>
          </div>
        );

        if (clickable) {
          return (
            <button
              key={alert.id}
              type="button"
              className={className}
              style={
                rich
                  ? { display: "flex", width: "100%", textAlign: "left", border: "none", cursor: "pointer" }
                  : { width: "100%", textAlign: "left", marginBottom: "0.5rem", cursor: "pointer" }
              }
              onClick={() => onNavigate!(panel!)}
            >
              {content}
            </button>
          );
        }

        return (
          <div className={className} key={alert.id} style={rich ? undefined : { marginBottom: "0.5rem" }}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
