"use client";

import { useCallback, useEffect, useState } from "react";
import type { AdminPeriod } from "@/lib/admin-period";
import type {
  AdminDashboardData,
  AdminFinanceData,
  AdminMaintenanceData,
  AdminOverviewData,
} from "@/lib/admin/types";
import type { AdminPanel } from "@/components/admin/admin-data";

const OPS_PANELS = new Set<AdminPanel>(["overview", "dashboard", "finance", "maintenance"]);
const POLL_MS = 30_000;

type OpsState = {
  overview: AdminOverviewData | null;
  dashboard: AdminDashboardData | null;
  finance: AdminFinanceData | null;
  maintenance: AdminMaintenanceData | null;
};

const emptyOps: OpsState = {
  overview: null,
  dashboard: null,
  finance: null,
  maintenance: null,
};

export function useAdminOps(activePanel: AdminPanel, period: AdminPeriod, enabled: boolean) {
  const [ops, setOps] = useState<OpsState>(emptyOps);
  const [loading, setLoading] = useState(false);

  const reloadOps = useCallback(async () => {
    if (!enabled || !OPS_PANELS.has(activePanel)) return;

    setLoading(true);
    try {
      if (activePanel === "overview") {
        const res = await fetch(`/api/admin/overview?period=${period}`);
        if (res.ok) {
          const overview = (await res.json()) as AdminOverviewData;
          setOps((prev) => ({ ...prev, overview }));
        }
      } else if (activePanel === "dashboard") {
        const res = await fetch(`/api/admin/dashboard?period=${period}`);
        if (res.ok) {
          const dashboard = (await res.json()) as AdminDashboardData;
          setOps((prev) => ({ ...prev, dashboard }));
        }
      } else if (activePanel === "finance") {
        const res = await fetch("/api/admin/finance");
        if (res.ok) {
          const finance = (await res.json()) as AdminFinanceData;
          setOps((prev) => ({ ...prev, finance }));
        }
      } else if (activePanel === "maintenance") {
        const res = await fetch("/api/admin/maintenance");
        if (res.ok) {
          const maintenance = (await res.json()) as AdminMaintenanceData;
          setOps((prev) => ({ ...prev, maintenance }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [activePanel, enabled, period]);

  useEffect(() => {
    void reloadOps();
  }, [reloadOps]);

  useEffect(() => {
    if (!enabled || !OPS_PANELS.has(activePanel)) return;
    const id = window.setInterval(() => void reloadOps(), POLL_MS);
    return () => window.clearInterval(id);
  }, [activePanel, enabled, reloadOps]);

  return { ...ops, opsLoading: loading, reloadOps };
}
