"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { VehicleCard, type VehicleListItem } from "@/components/vehicles/VehicleCard";
import { VehicleFilters, type VehicleCatalogFilters } from "@/components/vehicles/VehicleFilters";
import { parseVehiclesListResponse } from "@/lib/fleet/api";
import { rentalTypeLabel } from "@/lib/booking-options";
import {
  cartItemFromVehicleListItem,
  MAX_CART_VEHICLES,
} from "@/lib/booking/cart";
import { useBookingCart } from "@/hooks/useBookingCart";
import { toast } from "@/lib/toast";

const POLL_MS = 30_000;

type VehicleCatalogInnerProps = {
  initialFilters?: Partial<VehicleCatalogFilters>;
};

export function VehicleCatalogInner({ initialFilters }: VehicleCatalogInnerProps) {
  const router = useRouter();
  const { addMany, count, items } = useBookingCart();
  const [filters, setFilters] = useState<VehicleCatalogFilters>({
    category: initialFilters?.category ?? "",
    city: initialFilters?.city ?? "",
    start: initialFilters?.start ?? "",
    end: initialFilters?.end ?? "",
    rentalType: initialFilters?.rentalType,
  });
  const [vehicles, setVehicles] = useState<VehicleListItem[] | null>(null);
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null);
  const [selectedVehicleIds, setSelectedVehicleIds] = useState<string[]>([]);

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (filters.category) params.set("category", filters.category);
    if (filters.city) params.set("city", filters.city);
    if (filters.start) params.set("start", filters.start);
    if (filters.end) params.set("end", filters.end);
    if (filters.start && filters.end) params.set("onlyAvailable", "1");

    void fetch(`/api/vehicles?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setVehicles(parseVehiclesListResponse(data));
        setRefreshedAt(
          typeof data === "object" && data && "meta" in data && data.meta
            ? (data.meta as { refreshedAt?: string }).refreshedAt ?? new Date().toISOString()
            : new Date().toISOString(),
        );
      })
      .catch(() => setVehicles([]));
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!filters.start || !filters.end) return;
    const id = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(id);
  }, [filters.start, filters.end, load]);

  const cartVehicleIds = useMemo(() => new Set(items.map((item) => item.vehicleId)), [items]);

  const selectedVehicles = useMemo(() => {
    if (!vehicles) return [];
    const selectedIds = new Set(selectedVehicleIds);
    return vehicles.filter((vehicle) => selectedIds.has(vehicle.id) && !cartVehicleIds.has(vehicle.id));
  }, [cartVehicleIds, selectedVehicleIds, vehicles]);

  const visibleSelectableVehicles = useMemo(() => {
    if (!vehicles) return [];
    return vehicles.filter(
      (vehicle) => vehicle.availableForDates !== false && !cartVehicleIds.has(vehicle.id),
    );
  }, [cartVehicleIds, vehicles]);

  const remainingCartSlots = Math.max(MAX_CART_VEHICLES - count, 0);
  const selectedVehicleCount = selectedVehicles.length;

  const handleFiltersChange = useCallback((nextFilters: VehicleCatalogFilters) => {
    setSelectedVehicleIds([]);
    setVehicles(null);
    setFilters(nextFilters);
  }, []);

  function selectVisibleVehicles() {
    if (remainingCartSlots <= 0) {
      toast.error(`Maximum ${MAX_CART_VEHICLES} véhicules par réservation.`);
      return;
    }

    const visibleIds = visibleSelectableVehicles.map((vehicle) => vehicle.id);
    const next = selectedVehicles.map((vehicle) => vehicle.id);
    for (const id of visibleIds) {
      if (next.includes(id)) continue;
      if (next.length >= remainingCartSlots) break;
      next.push(id);
    }

    if (next.length === selectedVehicleCount) {
      toast.info("Tous les véhicules visibles sont déjà sélectionnés.");
      return;
    }

    setSelectedVehicleIds(next);
    if (visibleIds.length > next.length) {
      toast.info(`Sélection limitée à ${MAX_CART_VEHICLES} véhicules.`);
    }
  }

  function handleAddSelected(redirectToCart: boolean) {
    if (selectedVehicles.length === 0) {
      toast.info("Sélectionnez au moins un véhicule dans la grille.");
      return;
    }

    const result = addMany(selectedVehicles.map(cartItemFromVehicleListItem));
    const cartIds = new Set(result.items.map((item) => item.vehicleId));
    setSelectedVehicleIds((current) => current.filter((id) => !cartIds.has(id)));

    if (result.addedCount > 0) {
      toast.success(
        `${result.addedCount} véhicule${result.addedCount > 1 ? "s" : ""} ajouté${
          result.addedCount > 1 ? "s" : ""
        } à votre sélection.`,
      );
    } else if (result.duplicateCount > 0) {
      toast.info("Les véhicules choisis sont déjà dans votre sélection.");
    }

    if (result.fullCount > 0) {
      toast.error(`Maximum ${MAX_CART_VEHICLES} véhicules par réservation.`);
    }

    if (redirectToCart) {
      if (result.items.length >= 2) {
        router.push("/reservation/panier");
      } else {
        toast.info("Ajoutez au moins 2 véhicules pour une réservation groupée.");
      }
    }
  }

  const cardSearchParams =
    filters.start && filters.end
      ? {
          start: filters.start,
          end: filters.end,
          city: filters.city,
          rentalType: filters.rentalType,
        }
      : filters.rentalType
        ? { rentalType: filters.rentalType }
        : undefined;

  return (
    <div className="space-y-8">
      {filters.rentalType ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Formule présélectionnée : <strong>{rentalTypeLabel(filters.rentalType)}</strong> — modifiable
          sur la fiche véhicule lors de la réservation.
        </p>
      ) : null}
      <VehicleFilters filters={filters} onChange={handleFiltersChange} />

      {filters.start && filters.end ? (
        <p className="text-sm text-zinc-500">
          Disponibilité mise à jour en temps réel pour vos dates
          {refreshedAt
            ? ` · ${new Date(refreshedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`
            : ""}
        </p>
      ) : null}

      {vehicles && vehicles.length > 0 ? (
        <div className={`vehicle-selection-toolbar ${selectedVehicleCount > 0 ? "is-active" : ""}`}>
          <div>
            <p className="vehicle-selection-toolbar__title">
              {selectedVehicleCount > 0
                ? `${selectedVehicleCount} véhicule${selectedVehicleCount > 1 ? "s" : ""} sélectionné${
                    selectedVehicleCount > 1 ? "s" : ""
                  }`
                : "Sélection groupée"}
            </p>
            <p className="vehicle-selection-toolbar__hint">
              {selectedVehicleCount > 0
                ? "Ajoutez-les à Ma sélection pour réserver le même créneau."
                : "Sélectionnez plusieurs véhicules dans la grille, ou prenez tous les véhicules visibles."}
            </p>
          </div>
          <div className="vehicle-selection-toolbar__actions">
            <button type="button" className="vehicle-selection-toolbar__secondary" onClick={selectVisibleVehicles}>
              Tout sélectionner visible
            </button>
            {selectedVehicleCount > 0 ? (
              <button
                type="button"
                className="vehicle-selection-toolbar__secondary"
                onClick={() => setSelectedVehicleIds([])}
              >
                Effacer
              </button>
            ) : null}
            {count > 0 ? (
              <Link href="/reservation/panier" className="vehicle-selection-toolbar__secondary">
                Voir ma sélection ({count})
              </Link>
            ) : null}
            <button
              type="button"
              className="vehicle-selection-toolbar__primary"
              disabled={selectedVehicleCount === 0}
              onClick={() => handleAddSelected(false)}
            >
              Ajouter à ma sélection
            </button>
            <button
              type="button"
              className="vehicle-selection-toolbar__primary"
              disabled={selectedVehicleCount === 0}
              onClick={() => handleAddSelected(true)}
            >
              Ajouter et réserver
            </button>
          </div>
        </div>
      ) : null}

      {vehicles === null ? (
        <div className="gr-vehicle-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl bg-zinc-200" />
          ))}
        </div>
      ) : vehicles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-12 text-center">
          <p className="text-lg font-medium text-zinc-700">Aucun véhicule disponible</p>
          <p className="mt-2 text-sm text-zinc-500">
            Modifiez vos filtres ou vos dates, ou initialisez la base avec{" "}
            <code className="rounded bg-zinc-200 px-1">npx prisma db seed</code>
          </p>
        </div>
      ) : (
        <div className="gr-vehicle-grid">
          {vehicles.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              searchParams={cardSearchParams}
              hideImageOverlay
              hideEyebrow
            />
          ))}
        </div>
      )}
    </div>
  );
}
