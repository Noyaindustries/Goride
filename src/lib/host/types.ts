import type { VehicleListingStatus, VehicleStatus } from "@prisma/client";

export type HostVehicleRow = {
  id: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  licensePlate: string;
  pricePerDay: number;
  status: VehicleStatus;
  listingStatus: VehicleListingStatus;
  listingNote: string | null;
  agencyName: string;
  agencyCity: string;
  imageUrl: string | null;
  bookingsCount: number;
  submittedAt: string | null;
  publishedAt: string | null;
};

export type HostBookingRow = {
  id: string;
  vehicleLabel: string;
  clientName: string;
  startDate: string;
  endDate: string;
  status: string;
  totalPrice: number;
  currency: string;
  hostEarnings: number;
};

export type HostDashboardPayload = {
  stats: {
    totalVehicles: number;
    onlineVehicles: number;
    pendingReview: number;
    activeBookings: number;
    monthEarnings: number;
  };
  recentBookings: HostBookingRow[];
  vehicles: HostVehicleRow[];
};
