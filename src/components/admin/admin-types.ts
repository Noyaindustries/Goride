import type { AdminPeriod } from "@/lib/admin-period";

export type AdminStats = {
  totalVehicles: number;
  availableVehicles: number;
  activeRentals: number;
  pendingBookings: number;
  totalRevenue: number;
  periodRevenue: number;
  periodBookings: number;
  totalUsers: number;
  maintenanceVehicles: number;
  occupancyRate: number;
  currency: string;
  period: AdminPeriod;
};

export type AdminAgencyRow = {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string | null;
  isActive: boolean;
  latitude?: number;
  longitude?: number;
  vehicleCount: number;
  activeBookings: number;
};

export type AdminBookingRow = {
  id: string;
  customerName: string;
  customerEmail: string;
  vehicleLabel: string;
  vehicleCategory: string;
  agencyCity: string;
  status: string;
  confirmationType?: string | null;
  adminValidatedAt?: string | null;
  needsAdminValidation?: boolean;
  totalPrice: number;
  currency: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  discountAmount: number;
  promoCode: string | null;
  promotionLabels: string[];
};

export type AdminPromoCampaignRow = {
  id: string;
  code: string;
  kind: string;
  title: string;
  description: string | null;
  discountType: string;
  discountValue: number;
  minBookingAmount: number | null;
  maxDiscount: number | null;
  validFrom: string | null;
  validUntil: string | null;
  flashEndsAt: string | null;
  maxRedemptions: number | null;
  redemptionCount: number;
  isActive: boolean;
  organizationId: string | null;
  organizationName: string | null;
  createdAt: string;
};

export type AdminFleetRow = {
  id: string;
  agencyId: string;
  label: string;
  brand: string;
  model: string;
  imageUrl: string;
  category: string;
  status: string;
  agencyCity: string;
  agencyName: string;
  pricePerDay: number;
  defaultRentalType?: "horaire" | "journaliere";
  currency: string;
  mileage: number;
  fuelLevel: number;
  licensePlate: string;
  ownerId?: string | null;
  listingStatus?: string;
  listingNote?: string | null;
};

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  profileType: string;
  identityStatus: string;
  phoneVerified?: boolean;
  emailVerified?: boolean;
  accountStatus: string;
  bookingsCount: number;
  createdAt: string;
};

export type AdminPaymentRow = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  method: string;
  customerName: string;
  vehicleLabel: string;
  paidAt: string | null;
  createdAt: string;
};
