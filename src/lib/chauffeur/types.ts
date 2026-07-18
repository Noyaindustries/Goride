import type { ChauffeurMissionStatus, ChauffeurOnlineStatus } from "@prisma/client";

export type ChauffeurMissionRow = {
  id: string;
  bookingId: string;
  status: ChauffeurMissionStatus;
  clientName: string;
  vehicleName: string;
  vehicleCategory: string;
  pickupLabel: string;
  destinationLabel: string;
  scheduledStart: string;
  scheduledEnd: string;
  earnings: number;
  currency: string;
  agencyName: string;
  bookingStatus: string;
};

export type ChauffeurDashboardPayload = {
  profile: {
    name: string;
    onlineStatus: ChauffeurOnlineStatus;
    rating: number;
    totalMissions: number;
    totalEarnings: number;
    yearsExperience: number;
    verified: boolean;
  };
  stats: {
    todayMissions: number;
    weekEarnings: number;
    monthEarnings: number;
    completionRate: number;
    activeMissionId: string | null;
  };
  upcoming: ChauffeurMissionRow[];
  active: ChauffeurMissionRow | null;
  recent: ChauffeurMissionRow[];
};

export type ChauffeurEarningsPayload = {
  totalEarnings: number;
  monthEarnings: number;
  pendingPayout: number;
  completedMissions: number;
  byMonth: { month: string; amount: number; missions: number }[];
  recentPayouts: { id: string; label: string; amount: number; date: string }[];
};
