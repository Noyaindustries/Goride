import type { RentalType, TravelZone, VehiclePickupLocation } from "@/lib/booking-options";
import type { AdditionalServiceSelection } from "@/lib/additional-services/types";
import type { InsuranceSelection } from "@/lib/insurance/types";
import type { RoadsideAssistanceSelection } from "@/lib/roadside-assistance/types";
import type { VehicleOptionSelection } from "@/lib/vehicle-options/types";
import type { BookingPriceBreakdown } from "@/lib/bookings";

export type PriceAdjustmentKind =
  | "demand"
  | "season"
  | "duration"
  | "young_driver"
  | "airport"
  | "last_minute";

export type PriceAdjustment = {
  kind: PriceAdjustmentKind;
  code: string;
  label: string;
  multiplier: number;
  amountImpact: number;
};

export type DynamicPriceBreakdown = BookingPriceBreakdown & {
  baseHourlyRate: number;
  adjustedHourlyRate: number;
  baseRentalSubtotal: number;
  adjustments: PriceAdjustment[];
  demandScore: number;
  demandLevel: "low" | "medium" | "high";
  seasonLabel: string | null;
  dynamicEnabled: boolean;
};

export type BookingQuoteInput = {
  vehicleId: string;
  category: string;
  basePricePerDay: number;
  currency: string;
  agencyCity: string;
  rentalType: RentalType;
  durationDays: number;
  durationHours: number;
  start: Date;
  end: Date;
  travelZone?: TravelZone;
  pickupLocation?: Pick<VehiclePickupLocation, "label" | "address" | "city"> | null;
  youngDriver?: boolean;
  driverAge?: number;
  vehicleOptions?: VehicleOptionSelection[];
  additionalServices?: AdditionalServiceSelection[];
  insurance?: InsuranceSelection;
  roadsideAssistance?: RoadsideAssistanceSelection;
};
