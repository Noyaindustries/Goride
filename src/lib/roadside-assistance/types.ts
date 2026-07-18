import type {
  RoadsideAssistancePackageId,
  RoadsideAssistIncidentType,
} from "@/lib/roadside-assistance/catalog";

export type RoadsideAssistanceSelection = {
  packageId: RoadsideAssistancePackageId;
};

export type RoadsideAssistanceLine = {
  id: RoadsideAssistancePackageId;
  label: string;
  amount: number;
  included: boolean;
  unitLabel: string;
};

export type RoadsideAssistanceQuote = {
  packageId: RoadsideAssistancePackageId;
  lines: RoadsideAssistanceLine[];
  subtotal: number;
};

export type RoadsideAssistRequestDto = {
  id: string;
  incidentType: RoadsideAssistIncidentType;
  status: string;
  latitude: number;
  longitude: number;
  notes: string | null;
  caseRef: string | null;
  createdAt: string;
};
