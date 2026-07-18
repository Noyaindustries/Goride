import type { CheckoutStep } from "@prisma/client";
import type { DamageAnalysisResult } from "@/lib/checkout/damage-ai";
import type { CheckoutFeesResult } from "@/lib/checkout/fees";

export type ReturnChecklistItem = {
  id: string;
  label: string;
  checked: boolean;
};

export type CheckoutPublicState = {
  enabled: boolean;
  bookingId: string;
  bookingStatus: string;
  currentStep: CheckoutStep;
  stepsCompleted: {
    inspection: boolean;
    damageReview: boolean;
    fees: boolean;
    invoice: boolean;
  };
  vehicle: {
    id: string;
    label: string;
    licensePlate: string;
    fuelType: string;
  };
  agency: { name: string; city: string };
  booking: {
    startDate: string;
    endDate: string;
    totalPrice: number;
    currency: string;
    fuelAtPickup: number | null;
  };
  inspection: {
    photoUrls: string[];
    videoUrls: string[];
    checklist: ReturnChecklistItem[];
    notes: string | null;
    fuelAtReturn: number | null;
    odometerAtReturn: number | null;
    minPhotos: number;
  };
  pickupPhotos: string[];
  damageAnalysis: DamageAnalysisResult | null;
  aiEnabled: boolean;
  fees: CheckoutFeesResult | null;
  feesAccepted: boolean;
  invoice: {
    number: string | null;
    html: string | null;
    issuedAt: string | null;
    balanceDue: number;
    balancePaid: boolean;
  };
  completedAt: string | null;
};
