import type { AdditionalServiceId } from "@/lib/additional-services/catalog";

export type ChauffeurMissionType =
  | "transfer"
  | "disposal"
  | "event"
  | "airport"
  | "business";

export type ChauffeurRequestDetails = {
  missionType: ChauffeurMissionType;
  pickupDetail?: string;
  destinationDetail?: string;
  passengerCount?: number;
  language?: string;
  notes?: string;
};

export type AdditionalServiceSelection = {
  id: AdditionalServiceId;
  chauffeurRequest?: ChauffeurRequestDetails;
};

export type AdditionalServiceLine = {
  id: AdditionalServiceId;
  label: string;
  amount: number;
  unitLabel: string;
};

export type AdditionalServicesQuote = {
  lines: AdditionalServiceLine[];
  subtotal: number;
};
