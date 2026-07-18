"use client";

import { useCallback, useEffect, useState } from "react";
import type { HostDashboardPayload, HostBookingRow, HostVehicleRow } from "@/lib/host/types";

export function useHostDashboard(enabled: boolean) {
  const [data, setData] = useState<HostDashboardPayload | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await fetch("/api/host/dashboard");
      if (res.status === 401) {
        setForbidden(true);
        setData(null);
        return;
      }
      if (!res.ok) throw new Error();
      setForbidden(false);
      setData((await res.json()) as HostDashboardPayload);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, forbidden, reload };
}

export function useHostVehicles(enabled: boolean) {
  const [vehicles, setVehicles] = useState<HostVehicleRow[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await fetch("/api/host/vehicles");
      if (!res.ok) throw new Error();
      const json = (await res.json()) as { vehicles: HostVehicleRow[] };
      setVehicles(json.vehicles);
    } catch {
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { vehicles, loading, reload };
}

export function useHostBookings(enabled: boolean) {
  const [bookings, setBookings] = useState<HostBookingRow[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await fetch("/api/host/bookings");
      if (!res.ok) throw new Error();
      const json = (await res.json()) as { bookings: HostBookingRow[] };
      setBookings(json.bookings);
    } catch {
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { bookings, loading, reload };
}

export function useHostEarnings(enabled: boolean) {
  const [data, setData] = useState<{
    totalEarnings: number;
    monthEarnings: number;
    completedBookings: number;
    byMonth: { month: string; amount: number }[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await fetch("/api/host/earnings");
      if (!res.ok) throw new Error();
      setData(await res.json());
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, reload };
}
