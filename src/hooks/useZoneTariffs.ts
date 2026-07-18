"use client";

import { useCallback, useEffect, useState } from "react";
import type { RentalZoneTariffRecord } from "@/lib/fleet/zone-tariffs";
import type { ServiceZone } from "@/lib/fleet/service-zones";

export function useZoneTariffs(zone?: ServiceZone) {
  const [tariffs, setTariffs] = useState<RentalZoneTariffRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const qs = zone ? `?zone=${encodeURIComponent(zone)}` : "";
      const res = await fetch(`/api/admin/zone-tariffs${qs}`);
      if (!res.ok) {
        setTariffs([]);
        return;
      }
      const data = (await res.json()) as { tariffs: RentalZoneTariffRecord[] };
      setTariffs(data.tariffs ?? []);
    } finally {
      setLoading(false);
    }
  }, [zone]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { tariffs, loading, refresh };
}
