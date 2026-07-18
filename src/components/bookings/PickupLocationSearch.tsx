"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  placeToPickupLocation,
  type VehiclePickupLocation,
} from "@/lib/booking-options";
import type { PlaceSearchHit } from "@/lib/places";
import {
  bookingInputClass,
  bookingLabelClass,
} from "@/components/bookings/booking-styles";

const inputClass =
  "w-full min-w-0 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

const compactInputClass =
  "pickup-search-input w-full min-w-0 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg3)] px-3 py-2 pr-9 text-sm text-[var(--text)] outline-none transition focus:border-emerald-500/40";

type PickupLocationSearchProps = {
  /** @deprecated Conservé pour compatibilité — ignoré. */
  agencies?: VehiclePickupLocation[];
  /** @deprecated Conservé pour compatibilité — ignoré. */
  agenciesLoading?: boolean;
  value: VehiclePickupLocation | null;
  onChange: (location: VehiclePickupLocation | null) => void;
  initialCity?: string;
  variant?: "panel" | "compact" | "premium";
  allowClear?: boolean;
};

function isSameLocation(a: VehiclePickupLocation | null, b: VehiclePickupLocation): boolean {
  return a?.id === b.id && a?.source === b.source;
}

export function PickupLocationSearch({
  value,
  onChange,
  initialCity,
  variant = "panel",
  allowClear = false,
}: PickupLocationSearchProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(initialCity ?? "");
  const [open, setOpen] = useState(false);
  const [places, setPlaces] = useState<PlaceSearchHit[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const isCompact = variant === "compact";
  const isPremium = variant === "premium";

  useEffect(() => {
    if (initialCity) setQuery(initialCity);
  }, [initialCity]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setPlaces([]);
      setPlacesLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setPlacesLoading(true);
      void fetch(`/api/places/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : []))
        .then((data: PlaceSearchHit[]) => setPlaces(data))
        .catch(() => {
          if (!controller.signal.aborted) setPlaces([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setPlacesLoading(false);
        });
    }, 350);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  const showDropdown = open && (query.trim().length > 0 || allowClear);
  const searchBusy = placesLoading;

  function selectPlace(place: PlaceSearchHit) {
    const location = placeToPickupLocation(place);
    onChange(location);
    setQuery(place.name);
    setOpen(false);
  }

  function clearSelection() {
    onChange(null);
    setQuery("");
    setOpen(false);
  }

  return (
    <div
      ref={rootRef}
      className={
        isCompact
          ? "pickup-location-search search-field-pickup relative"
          : isPremium
            ? "pickup-location-search booking-panel"
            : "pickup-location-search rounded-xl border border-emerald-100 bg-emerald-50/60 p-4"
      }
    >
      {!isCompact ? (
        <>
          <label
            htmlFor={`${listId}-input`}
            className={isPremium ? bookingLabelClass : "flex items-center gap-1.5 text-xs font-medium text-zinc-600"}
          >
            <i className={`fas fa-map-marker-alt ${isPremium ? "" : "text-emerald-600"}`} aria-hidden />
            Point de départ
          </label>
          <p className={`mt-1 text-xs ${isPremium ? "text-[var(--bk-muted,#64748b)]" : "text-zinc-500"}`}>
            Recherchez une rue, une adresse, une ville, un pays ou un lieu (aéroport, hôtel…).
          </p>
        </>
      ) : null}

      <div className={isCompact ? "relative" : "relative mt-3"}>
        <input
          id={`${listId}-input`}
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            if (allowClear && !e.target.value.trim()) onChange(null);
          }}
          onFocus={() => setOpen(true)}
          placeholder={isCompact ? "Ville, adresse, aéroport…" : "Ex. Plateau, aéroport FHB, hôtel Ivoire…"}
          className={isCompact ? compactInputClass : isPremium ? bookingInputClass : inputClass}
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={`${listId}-listbox`}
          aria-autocomplete="list"
          autoComplete="off"
        />
        <i
          className={`fas ${searchBusy ? "fa-spinner fa-spin" : "fa-search"} pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-zinc-400`}
          aria-hidden
        />

        {showDropdown ? (
          <ul
            id={`${listId}-listbox`}
            role="listbox"
            className={`absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border py-1 shadow-lg ${
              isCompact ? "border-[var(--border)] bg-[var(--bg2)]" : "border-zinc-200 bg-white"
            }`}
          >
            {allowClear ? (
              <li role="option" aria-selected={!value}>
                <button
                  type="button"
                  className="flex w-full px-3 py-2.5 text-left text-sm text-zinc-500 transition hover:bg-emerald-50"
                  onClick={clearSelection}
                >
                  Toutes les villes
                </button>
              </li>
            ) : null}

            {query.trim().length >= 2 ? (
              <li className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
                Lieux et adresses
              </li>
            ) : null}

            {placesLoading && query.trim().length >= 2 ? (
              <li className="px-3 py-2.5 text-sm text-zinc-500">Recherche de lieux…</li>
            ) : null}

            {!placesLoading && query.trim().length >= 2 && places.length === 0 ? (
              <li className="px-3 py-2.5 text-sm text-zinc-500">Aucun lieu trouvé pour cette recherche.</li>
            ) : null}

            {places.map((place) => {
              const location = placeToPickupLocation(place);
              const selected = isSameLocation(value, location);
              return (
                <li key={location.id} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    className={`flex w-full flex-col gap-0.5 px-3 py-2.5 text-left text-sm transition hover:bg-sky-50 ${
                      selected ? "bg-sky-50/80" : ""
                    }`}
                    onClick={() => selectPlace(place)}
                  >
                    <span className="flex items-center gap-2 font-semibold text-zinc-900">
                      {place.name}
                      <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
                        Lieu
                      </span>
                    </span>
                    <span className="text-zinc-600">
                      {place.address}
                      {place.city ? `, ${place.city}` : ""}
                    </span>
                  </button>
                </li>
              );
            })}

            {query.trim().length < 2 && !allowClear ? (
              <li className="px-3 py-2.5 text-sm text-zinc-500">
                Saisissez au moins 2 caractères pour rechercher un lieu.
              </li>
            ) : null}
          </ul>
        ) : null}
      </div>

      {!isCompact && !value ? (
        <p className="mt-3 text-sm text-amber-800">
          Choisissez un lieu dans les résultats de recherche.
        </p>
      ) : null}
    </div>
  );
}
