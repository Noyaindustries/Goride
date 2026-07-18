"use client";

import { useCallback, useEffect, useState } from "react";
import {
  addVehiclesToCart,
  addVehicleToCart,
  loadBookingCart,
  removeVehicleFromCart,
  type BookingCartItem,
} from "@/lib/booking/cart";

export function useBookingCart() {
  const [items, setItems] = useState<BookingCartItem[]>(() => loadBookingCart());

  const refresh = useCallback(() => {
    setItems(loadBookingCart());
  }, []);

  useEffect(() => {
    const onUpdate = () => refresh();
    window.addEventListener("goride-cart-updated", onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener("goride-cart-updated", onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, [refresh]);

  const add = useCallback(
    (item: BookingCartItem) => {
      const result = addVehicleToCart(item);
      if (result.ok) {
        setItems(result.items);
      }
      return result;
    },
    [],
  );

  const addMany = useCallback((cartItems: BookingCartItem[]) => {
    const result = addVehiclesToCart(cartItems);
    setItems(result.items);
    return result;
  }, []);

  const remove = useCallback((vehicleId: string) => {
    const next = removeVehicleFromCart(vehicleId);
    setItems(next);
    return next;
  }, []);

  return { items, count: items.length, add, addMany, remove, refresh };
}
