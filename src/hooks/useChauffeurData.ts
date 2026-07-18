"use client";

import { useCallback, useEffect, useState } from "react";
import type { ChauffeurDashboardPayload } from "@/lib/chauffeur/types";
import type { ChauffeurEarningsPayload } from "@/lib/chauffeur/types";
import type { ChauffeurMissionRow } from "@/lib/chauffeur/types";
import type { ChauffeurProfilePayload } from "@/lib/chauffeur/profile";

export function useChauffeurDashboard(enabled: boolean) {
  const [data, setData] = useState<ChauffeurDashboardPayload | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await fetch("/api/chauffeur/dashboard");
      if (res.status === 403 || res.status === 401) {
        setForbidden(true);
        setData(null);
        return;
      }
      if (!res.ok) throw new Error();
      setForbidden(false);
      setData((await res.json()) as ChauffeurDashboardPayload);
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

export function useChauffeurMissions(enabled: boolean) {
  const [missions, setMissions] = useState<ChauffeurMissionRow[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await fetch("/api/chauffeur/missions");
      if (!res.ok) throw new Error();
      const json = (await res.json()) as { missions: ChauffeurMissionRow[] };
      setMissions(json.missions);
    } catch {
      setMissions([]);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { missions, loading, reload };
}

export function useChauffeurEarnings(enabled: boolean) {
  const [data, setData] = useState<ChauffeurEarningsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await fetch("/api/chauffeur/earnings");
      if (!res.ok) throw new Error();
      setData((await res.json()) as ChauffeurEarningsPayload);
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

export function useChauffeurProfile(enabled: boolean) {
  const [data, setData] = useState<ChauffeurProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await fetch("/api/chauffeur/profile");
      if (!res.ok) throw new Error();
      setData((await res.json()) as ChauffeurProfilePayload);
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
