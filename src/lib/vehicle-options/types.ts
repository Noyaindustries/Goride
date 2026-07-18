import type { VehicleOptionId } from "@/lib/vehicle-options/catalog";

export type VehicleOptionSelection = {
  id: VehicleOptionId;
  quantity: number;
};

export type VehicleOptionLine = {
  id: VehicleOptionId;
  label: string;
  quantity: number;
  unitLabel: string;
  unitAmount: number;
  amount: number;
  category: string;
};

export type VehicleOptionsQuote = {
  lines: VehicleOptionLine[];
  subtotal: number;
};
