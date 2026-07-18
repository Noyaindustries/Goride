"use client";

import { cartItemFromVehicleListItem } from "@/lib/booking/cart";
import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import { useBookingCart } from "@/hooks/useBookingCart";
import { toast } from "@/lib/toast";

type AddToCartButtonProps = {
  vehicle: VehicleListItem;
  className?: string;
  compact?: boolean;
};

export function AddToCartButton({ vehicle, className = "", compact = false }: AddToCartButtonProps) {
  const { add, items } = useBookingCart();
  const inCart = items.some((i) => i.vehicleId === vehicle.id);

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (inCart) {
      toast.info("Ce véhicule est déjà dans votre sélection.");
      return;
    }
    const result = add(cartItemFromVehicleListItem(vehicle));
    if (!result.ok) {
      if (result.reason === "full") {
        toast.error("Maximum 8 véhicules par réservation.");
      } else {
        toast.info("Ce véhicule est déjà dans votre sélection.");
      }
      return;
    }
    window.dispatchEvent(
      new CustomEvent("goride-marketplace-analytics", {
        detail: {
          type: "add_to_cart",
          vehicleId: vehicle.id,
          vehicleName: `${vehicle.brand} ${vehicle.model}`,
        },
      }),
    );
    toast.success(`${vehicle.brand} ${vehicle.model} ajouté à la sélection.`);
  }

  return (
    <button
      type="button"
      className={className}
      onClick={handleClick}
      aria-label={inCart ? "Déjà dans la sélection" : "Ajouter à la réservation multi-véhicules"}
    >
      {compact ? (
        <i className={`fas ${inCart ? "fa-check" : "fa-plus"}`} aria-hidden />
      ) : (
        <>
          <i className={`fas ${inCart ? "fa-check" : "fa-layer-group"}`} aria-hidden />{" "}
          {inCart ? "Ajouté" : "Ajouter"}
        </>
      )}
    </button>
  );
}
