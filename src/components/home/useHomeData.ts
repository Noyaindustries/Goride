"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import { parseSmartSearchResponse } from "@/lib/search/api";
import { toPickupLocation, type AgencyPickupRecord, type VehiclePickupLocation } from "@/lib/booking-options";
import type { PublicHomePayload } from "@/lib/public/home-payload";
import {
  defaultSearchDates,
  resolveHomeSearchCity,
  type FleetPill,
  type HomeSearchState,
  matchesFleetPill,
} from "@/lib/home-search";

export type HomeStats = PublicHomePayload["stats"];

export type UseHomeDataOptions = {
  initialHomeData?: PublicHomePayload | null;
  initialPickupAgencies?: VehiclePickupLocation[];
};

export function useHomeData(options: UseHomeDataOptions = {}) {
  const hasInitialHome = options.initialHomeData != null;
  const hasInitialAgencies = options.initialPickupAgencies !== undefined;

  const [search, setSearch] = useState<HomeSearchState>(() => ({
    city: "",
    pickupLocation: null,
    ...defaultSearchDates(),
    category: "",
    tripType: 0,
  }));
  const [fleetPill, setFleetPill] = useState<FleetPill>("all");
  const [pickupAgencies, setPickupAgencies] = useState<VehiclePickupLocation[]>(
    options.initialPickupAgencies ?? [],
  );
  const [pickupAgenciesLoading, setPickupAgenciesLoading] = useState(!hasInitialAgencies);
  const [vehicles, setVehicles] = useState<VehicleListItem[] | null>(null);
  const [homeData, setHomeData] = useState<PublicHomePayload | null>(
    options.initialHomeData ?? null,
  );

  useEffect(() => {
    if (!hasInitialAgencies) {
      void fetch("/api/agencies/pickup")
        .then((r) => r.json())
        .then((data: AgencyPickupRecord[]) => setPickupAgencies(data.map(toPickupLocation)))
        .catch(() => setPickupAgencies([]))
        .finally(() => setPickupAgenciesLoading(false));
    }

    if (!hasInitialHome) {
      void fetch("/api/public/home")
        .then((r) => (r.ok ? r.json() : null))
        .then((data: PublicHomePayload | null) => setHomeData(data))
        .catch(() => setHomeData(null));
    }
  }, [hasInitialAgencies, hasInitialHome]);

  const loadVehicles = useCallback((state: HomeSearchState) => {
    setVehicles(null);
    const city = resolveHomeSearchCity(state);
    void fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        city: city || undefined,
        category: state.category || undefined,
        start: state.startDate,
        end: state.endDate,
        onlyAvailable: Boolean(state.startDate && state.endDate),
        sort: "relevance",
      }),
    })
      .then((r) => r.json())
      .then((data) => setVehicles(parseSmartSearchResponse(data).vehicles))
      .catch(() => setVehicles([]));
  }, []);

  const searchCity = resolveHomeSearchCity(search);

  useEffect(() => {
    loadVehicles(search);
  }, [loadVehicles, search.category, searchCity, search.pickupLocation?.id, search.startDate, search.endDate]);

  const catalogFallback = useMemo(() => {
    const sections = homeData?.vehicleSections;
    if (!sections) return [];
    const seen = new Set<string>();
    const merged: VehicleListItem[] = [];
    for (const v of [
      ...sections.favorites,
      ...sections.bestPrice,
      ...sections.byCategory.flatMap((g) => g.vehicles),
      ...sections.byBrand.flatMap((g) => g.vehicles),
    ]) {
      if (seen.has(v.id)) continue;
      seen.add(v.id);
      merged.push(v);
    }
    return merged;
  }, [homeData?.vehicleSections]);

  const filteredVehicles = useMemo(() => {
    const base =
      vehicles && vehicles.length > 0 ? vehicles : catalogFallback.length > 0 ? catalogFallback : vehicles;
    if (!base) return null;
    return base.filter((v) => matchesFleetPill(v, fleetPill));
  }, [vehicles, catalogFallback, fleetPill]);

  const updateSearch = useCallback((patch: Partial<HomeSearchState>) => {
    setSearch((prev) => ({ ...prev, ...patch }));
  }, []);

  const runSearch = useCallback(
    (onEnterprise?: () => void) => {
      if (search.tripType === 2) {
        onEnterprise?.();
        return;
      }
      loadVehicles(search);
      document.getElementById("fleet")?.scrollIntoView({ behavior: "smooth" });
    },
    [loadVehicles, search],
  );

  return {
    search,
    updateSearch,
    runSearch,
    fleetPill,
    setFleetPill,
    pickupAgencies,
    pickupAgenciesLoading,
    vehicles: filteredVehicles,
    allVehicles: vehicles,
    vehiclesLoading: vehicles === null,
    stats: homeData?.stats ?? null,
    homeData,
    selectDestinationCity: (city: string) => {
      const match = pickupAgencies.find(
        (a) => a.city.toLowerCase() === city.toLowerCase(),
      );
      setSearch((prev) => ({
        ...prev,
        city,
        pickupLocation: match ?? prev.pickupLocation,
      }));
      document.getElementById("search-section")?.scrollIntoView({ behavior: "smooth" });
    },
  };
}
