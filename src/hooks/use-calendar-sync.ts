"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type CalendarSyncPayload = {
  version: string;
  blockedDates: string[];
  occupiedRanges: { start: string; end: string }[];
  forecastSummary?: string | null;
  days?: {
    date: string;
    status: string;
    forecast?: {
      availabilityScore: number;
      demandLevel: string;
      likelyAvailable: boolean;
    } | null;
  }[];
};

type UseCalendarSyncOptions = {
  vehicleId: string;
  year: number;
  month: number;
  withForecast?: boolean;
};

export function useCalendarSync({
  vehicleId,
  year,
  month,
  withForecast = true,
}: UseCalendarSyncOptions) {
  const [data, setData] = useState<CalendarSyncPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);
  const versionRef = useRef<string>("");

  const applyPayload = useCallback((body: Record<string, unknown>) => {
    if ("days" in body && Array.isArray(body.days)) {
      const blockedDates = (body.days as { date: string; status: string }[])
        .filter((d) => d.status !== "available" && d.status !== "past")
        .map((d) => d.date);
      setData({
        version: String(body.version ?? ""),
        blockedDates,
        occupiedRanges: Array.isArray(body.occupiedRanges)
          ? (body.occupiedRanges as CalendarSyncPayload["occupiedRanges"])
          : [],
        forecastSummary:
          typeof body.forecastSummary === "string" ? body.forecastSummary : null,
        days: body.days as CalendarSyncPayload["days"],
      });
    } else if ("calendar" in body && body.calendar) {
      const cal = body.calendar as {
        version: string;
        blockedDates: string[];
        occupiedRanges: CalendarSyncPayload["occupiedRanges"];
      };
      setData({
        version: cal.version,
        blockedDates: cal.blockedDates,
        occupiedRanges: cal.occupiedRanges,
      });
    }
    versionRef.current = String(body.version ?? versionRef.current);
  }, []);

  const loadFull = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        vehicleId,
        year: String(year),
        month: String(month),
      });
      if (withForecast) qs.set("forecast", "1");
      const res = await fetch(`/api/calendar/vehicle?${qs}`);
      if (!res.ok) throw new Error();
      const json = await res.json();
      applyPayload(json);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [vehicleId, year, month, withForecast, applyPayload]);

  useEffect(() => {
    void loadFull();
  }, [loadFull]);

  useEffect(() => {
    if (!vehicleId) return;

    const qs = new URLSearchParams({
      vehicleId,
      year: String(year),
      month: String(month),
    });

    let es: EventSource | null = null;

    try {
      es = new EventSource(`/api/calendar/stream?${qs}`);
      es.onopen = () => setLive(true);
      es.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data) as {
            version: string;
            calendar: {
              version: string;
              blockedDates: string[];
              occupiedRanges: CalendarSyncPayload["occupiedRanges"];
            };
          };
          if (parsed.version !== versionRef.current) {
            versionRef.current = parsed.version;
            setData((prev) => ({
              version: parsed.version,
              blockedDates: parsed.calendar.blockedDates,
              occupiedRanges: parsed.calendar.occupiedRanges,
              forecastSummary: prev?.forecastSummary ?? null,
              days: prev?.days,
            }));
          }
        } catch {
          /* ignore malformed */
        }
      };
      es.onerror = () => {
        setLive(false);
        es?.close();
        es = null;
      };
    } catch {
      setLive(false);
    }

    const poll = window.setInterval(async () => {
      try {
        const syncQs = new URLSearchParams({
          vehicleId,
          year: String(year),
          month: String(month),
          version: versionRef.current,
        });
        const res = await fetch(`/api/calendar/sync?${syncQs}`);
        if (!res.ok) return;
        const json = await res.json();
        if (json.changed && json.calendar) {
          applyPayload({ ...json.calendar, version: json.version });
        } else if (json.version) {
          versionRef.current = json.version;
        }
      } catch {
        /* ignore */
      }
    }, 12_000);

    return () => {
      es?.close();
      window.clearInterval(poll);
      setLive(false);
    };
  }, [vehicleId, year, month, applyPayload]);

  return { data, loading, live, reload: loadFull };
}
