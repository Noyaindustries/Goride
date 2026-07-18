"use client";

import Link from "next/link";
import { useBookingCart } from "@/hooks/useBookingCart";

export function BookingCartLink({ className = "" }: { className?: string }) {
  const { count } = useBookingCart();

  if (count < 1) return null;

  return (
    <Link
      href="/reservation/panier"
      className={className}
      aria-label={`Réservation multi-véhicules (${count} véhicule${count > 1 ? "s" : ""})`}
    >
      <i className="fas fa-layer-group" aria-hidden />
      <span className="booking-cart-link__count">{count}</span>
      <span className="booking-cart-link__label">Ma sélection</span>
    </Link>
  );
}
