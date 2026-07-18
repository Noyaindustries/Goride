import type { InsuranceAddonId, InsurancePackageId } from "@/lib/insurance/catalog";

export type InsuranceSelection = {
  packageId: InsurancePackageId;
  addons: InsuranceAddonId[];
};

export type InsuranceLine = {
  id: string;
  label: string;
  amount: number;
  included: boolean;
  unitLabel: string;
};

export type InsuranceQuote = {
  packageId: InsurancePackageId;
  lines: InsuranceLine[];
  subtotal: number;
};
