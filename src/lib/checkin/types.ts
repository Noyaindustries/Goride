import type { CheckinStep } from "@prisma/client";

export type InspectionChecklistItem = {
  id: string;
  label: string;
  checked: boolean;
};

export type TutorialStep = {
  id: string;
  title: string;
  body: string;
  icon: string;
};

export type CheckinPublicState = {
  enabled: boolean;
  bookingId: string;
  bookingStatus: string;
  currentStep: CheckinStep;
  stepsCompleted: {
    inspection: boolean;
    contract: boolean;
    tutorial: boolean;
    virtualKey: boolean;
  };
  vehicle: {
    id: string;
    label: string;
    brand: string;
    model: string;
    licensePlate: string;
    fuelType: string;
    transmission: string;
    features: string[];
    imageUrl: string | null;
    interiorHotspots: unknown;
  };
  agency: { name: string; city: string; address: string; phone: string | null };
  booking: {
    startDate: string;
    endDate: string;
    totalPrice: number;
    currency: string;
  };
  virtualKey: {
    qrUrl: string;
    unlockUrl: string;
    bluetoothPin: string;
    unlocked: boolean;
    expiresAt: string;
  } | null;
  inspection: {
    photoUrls: string[];
    videoUrls: string[];
    checklist: InspectionChecklistItem[];
    notes: string | null;
    minPhotos: number;
  };
  contract: {
    version: string;
    html: string;
    signed: boolean;
    signedAt: string | null;
  };
  tutorial: {
    steps: TutorialStep[];
    completedIds: string[];
  };
  completedAt: string | null;
};
