"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { BookingsList, type ReservationsFilter } from "@/components/bookings/BookingsList";

const FILTERS: { id: ReservationsFilter; label: string; icon: string }[] = [
  { id: "all", label: "Toutes", icon: "fa-list" },
  { id: "active", label: "En cours", icon: "fa-key" },
  { id: "upcoming", label: "À venir", icon: "fa-calendar-days" },
  { id: "attention", label: "À finaliser", icon: "fa-clock" },
  { id: "completed", label: "Terminées", icon: "fa-circle-check" },
  { id: "cancelled", label: "Annulées", icon: "fa-ban" },
];

function filterHref(id: ReservationsFilter, searchParams: URLSearchParams): string {
  const next = new URLSearchParams(searchParams);
  if (id === "all") next.delete("filter");
  else next.set("filter", id);
  const q = next.toString();
  return q ? `/compte/reservations?${q}` : "/compte/reservations";
}

export function AccountReservations() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawFilter = searchParams.get("filter");
  const filter: ReservationsFilter =
    FILTERS.some((f) => f.id === rawFilter) ? (rawFilter as ReservationsFilter) : "all";

  const activeFilterMeta = useMemo(
    () => FILTERS.find((f) => f.id === filter) ?? FILTERS[0],
    [filter],
  );

  return (
    <div className="account-reservations">
      <header className="account-reservations__hero">
        <div>
          <p className="account-reservations__eyebrow">Locations</p>
          <h1 className="account-reservations__title">Mes réservations</h1>
          <p className="account-reservations__sub">
            Suivez vos locations, payez l&apos;acompte, effectuez le check-in et le retour du véhicule.
          </p>
        </div>
        <Link href="/recherche" className="account-overview__cta">
          <i className="fas fa-plus" aria-hidden /> Nouvelle réservation
        </Link>
      </header>

      <nav className="account-reservations__filters" aria-label="Filtrer les réservations">
        {FILTERS.map((item) => {
          const href = filterHref(item.id, searchParams);
          const active = filter === item.id;
          return (
            <Link
              key={item.id}
              href={href}
              className={`account-reservations__filter${active ? " is-active" : ""}`}
              aria-current={active ? "true" : undefined}
            >
              <i className={`fas ${item.icon}`} aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {filter !== "all" ? (
        <p className="account-reservations__filter-hint">
          Affichage : <strong>{activeFilterMeta.label}</strong>
          <button
            type="button"
            className="account-reservations__clear-filter"
            onClick={() => router.push("/compte/reservations")}
          >
            Voir toutes
          </button>
        </p>
      ) : null}

      <BookingsList variant="account" filter={filter} />
    </div>
  );
}
