"use client";

import { useCallback, useEffect, useState } from "react";
import type { AdminPeriod } from "@/lib/admin-period";
import type {
  AdminBookingRow,
  AdminFleetRow,
  AdminPaymentRow,
  AdminStats,
  AdminUserRow,
} from "@/components/admin/admin-types";

type AdminData = {
  stats: AdminStats | null;
  bookings: AdminBookingRow[];
  fleet: AdminFleetRow[];
  users: AdminUserRow[];
  payments: AdminPaymentRow[];
};

const empty: AdminData = {
  stats: null,
  bookings: [],
  fleet: [],
  users: [],
  payments: [],
};

export function useAdminData(period: AdminPeriod) {
  const [data, setData] = useState<AdminData>(empty);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setForbidden(false);
    try {
      const [statsRes, bookingsRes, fleetRes, usersRes, paymentsRes] =
        await Promise.all([
          fetch(`/api/admin/stats?period=${period}`),
          fetch("/api/admin/bookings"),
          fetch("/api/admin/fleet"),
          fetch("/api/admin/users"),
          fetch("/api/admin/payments"),
        ]);

      if (statsRes.status === 403) {
        setForbidden(true);
        setData(empty);
        return;
      }

      const [stats, bookings, fleet, users, payments] = await Promise.all([
        statsRes.ok ? statsRes.json() : null,
        bookingsRes.ok ? bookingsRes.json() : [],
        fleetRes.ok ? fleetRes.json() : [],
        usersRes.ok ? usersRes.json() : [],
        paymentsRes.ok ? paymentsRes.json() : [],
      ]);

      setData({ stats, bookings, fleet, users, payments });
    } catch {
      setData(empty);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...data, loading, forbidden, reload };
}
