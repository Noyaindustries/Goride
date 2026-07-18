"use client";

import { useCallback, useEffect, useState } from "react";
import type { FleetCategoryRecord } from "@/lib/fleet/categories";

export function useFleetCategories(admin = false) {
  const [categories, setCategories] = useState<FleetCategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const url = admin ? "/api/admin/vehicle-categories" : "/api/vehicle-categories";
      const res = await fetch(url, { credentials: "same-origin" });
      if (!res.ok) {
        setCategories([]);
        return;
      }
      const data = (await res.json()) as {
        categories: FleetCategoryRecord[] | { slug: string; label: string }[];
      };
      setCategories(
        data.categories.map((c) => ({
          id: "id" in c && c.id ? c.id : c.slug,
          slug: c.slug,
          label: c.label,
          sortOrder: "sortOrder" in c ? (c.sortOrder ?? 0) : 0,
          vehicleCount: "vehicleCount" in c ? c.vehicleCount : undefined,
        })),
      );
    } catch {
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, [admin]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { categories, loading, refresh };
}
