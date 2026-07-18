import type { RentalType } from "@/lib/booking-options";
import { normalizeVehicleRentalType } from "@/lib/fleet/vehicle-pricing";

export type BookingCartItem = {
  vehicleId: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  pricePerDay: number;
  defaultRentalType: RentalType;
  currency: string;
  imageUrl?: string | null;
  agencyCity: string;
};

const STORAGE_KEY = "goride-booking-cart";
export const MAX_CART_VEHICLES = 8;

export function loadBookingCart(): BookingCartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BookingCartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.vehicleId === "string" &&
        typeof item.brand === "string" &&
        typeof item.model === "string",
    );
  } catch {
    return [];
  }
}

export function saveBookingCart(items: BookingCartItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_CART_VEHICLES)));
    window.dispatchEvent(new CustomEvent("goride-cart-updated"));
  } catch {
    /* quota */
  }
}

export function clearBookingCart(): void {
  saveBookingCart([]);
}

export function cartItemFromVehicleListItem(vehicle: {
  id: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  pricePerDay: number;
  defaultRentalType?: string | null;
  currency: string;
  imageUrl?: string | null;
  agencyCity: string;
}): BookingCartItem {
  return {
    vehicleId: vehicle.id,
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    category: vehicle.category,
    pricePerDay: vehicle.pricePerDay,
    defaultRentalType: normalizeVehicleRentalType(vehicle.defaultRentalType),
    currency: vehicle.currency,
    imageUrl: vehicle.imageUrl ?? null,
    agencyCity: vehicle.agencyCity,
  };
}

export function addVehicleToCart(item: BookingCartItem): {
  ok: true;
  items: BookingCartItem[];
} | { ok: false; reason: "duplicate" | "full" } {
  const current = loadBookingCart();
  if (current.some((v) => v.vehicleId === item.vehicleId)) {
    return { ok: false, reason: "duplicate" };
  }
  if (current.length >= MAX_CART_VEHICLES) {
    return { ok: false, reason: "full" };
  }
  const next = [...current, item];
  saveBookingCart(next);
  return { ok: true, items: next };
}

export function addVehiclesToCart(items: BookingCartItem[]): {
  items: BookingCartItem[];
  addedCount: number;
  duplicateCount: number;
  fullCount: number;
} {
  const current = loadBookingCart();
  const selectedIds = new Set(current.map((item) => item.vehicleId));
  const next = [...current];
  let addedCount = 0;
  let duplicateCount = 0;
  let fullCount = 0;

  for (const item of items) {
    if (selectedIds.has(item.vehicleId)) {
      duplicateCount += 1;
      continue;
    }

    if (next.length >= MAX_CART_VEHICLES) {
      fullCount += 1;
      continue;
    }

    next.push(item);
    selectedIds.add(item.vehicleId);
    addedCount += 1;
  }

  if (addedCount > 0) {
    saveBookingCart(next);
  }

  return { items: next, addedCount, duplicateCount, fullCount };
}

export function removeVehicleFromCart(vehicleId: string): BookingCartItem[] {
  const next = loadBookingCart().filter((v) => v.vehicleId !== vehicleId);
  saveBookingCart(next);
  return next;
}
