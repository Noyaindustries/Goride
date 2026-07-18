import type { AdminPeriod } from "@/lib/admin-period";

export type AdminAlertSeverity = "info" | "warning" | "danger" | "success";

export type AdminAlert = {
  id: string;
  severity: AdminAlertSeverity;
  title: string;
  description: string;
  href?: string;
};

export type AdminTimelineItem = {
  id: string;
  kind: "booking" | "payment" | "vehicle" | "security" | "maintenance";
  title: string;
  description: string;
  at: string;
};

export type AgencyPerformanceRow = {
  id: string;
  name: string;
  city: string;
  isActive: boolean;
  vehicleCount: number;
  bookingsCount: number;
  occupancyRate: number;
  revenue: number;
  activeBookings: number;
};

export type FleetStatusBreakdown = {
  disponible: number;
  reserve: number;
  en_location: number;
  maintenance: number;
  hors_service: number;
};

export type DashboardTrendPoint = {
  label: string;
  amount: number;
};

export type AdminDashboardData = {
  generatedAt: string;
  period: AdminPeriod;
  currency: string;
  operations: {
    totalVehicles: number;
    availableVehicles: number;
    activeRentals: number;
    pendingBookings: number;
    maintenanceVehicles: number;
    occupancyRate: number;
    periodRevenue: number;
    periodBookings: number;
    agencyCount: number;
  };
  alerts: AdminAlert[];
  timeline: AdminTimelineItem[];
  agencies: AgencyPerformanceRow[];
  reservationTrend: { label: string; economique: number; premium: number }[];
  revenueTrend: DashboardTrendPoint[];
  fleetByStatus: FleetStatusBreakdown;
};

export type AdminOverviewModules = {
  pendingKyc: number;
  openSecurityAlerts: number;
  activePromos: number;
};

export type AdminOverviewData = AdminDashboardData & {
  modules: AdminOverviewModules;
};

export type AccountingLine = {
  label: string;
  amount: number;
  sublabel?: string;
};

export type BankReconciliationSummary = {
  status: "matched" | "partial" | "pending";
  bankTotal: number;
  ledgerTotal: number;
  matchedCount: number;
  unmatchedCount: number;
  matchedRate: number;
  lastRunAt: string;
};

export type TreasurySnapshot = {
  cashIn: number;
  cashOut: number;
  balance: number;
  pendingIn: number;
  pendingOut: number;
};

export type VatSummary = {
  collected: number;
  deductible: number;
  netPayable: number;
  ratePercent: number;
  periodLabel: string;
  declarationStatus: "a_jour" | "a_preparer";
};

export type AdminFinanceData = {
  generatedAt: string;
  currency: string;
  accounting: AccountingLine[];
  netResult: number;
  marginPercent: number;
  reconciliation: BankReconciliationSummary;
  treasury: TreasurySnapshot;
  vat: VatSummary;
  recentInvoices: {
    id: string;
    reference: string;
    customerName: string;
    amount: number;
    status: string;
    dueLabel: string;
  }[];
};

export type RevisionTrackingRow = {
  vehicleId: string;
  label: string;
  licensePlate: string;
  agencyCity: string;
  mileage: number;
  lastServiceKm: number | null;
  nextServiceKm: number | null;
  kmOverdue: number | null;
  urgency: "ok" | "soon" | "overdue" | "immobilized";
  status: string;
};

export type PartsStockRow = {
  id: string;
  label: string;
  sku: string | null;
  quantity: number;
  minQuantity: number;
  levelPercent: number;
  isLow: boolean;
};

export type MaintenanceSupplierRow = {
  id: string;
  name: string;
  specialty: string;
  city: string;
  contractType: string;
  avgDelayHours: number;
  rating: number;
  phone: string | null;
  isActive: boolean;
};

export type MaintenanceWorkOrderRow = {
  id: string;
  vehicleId: string;
  vehicleLabel: string;
  licensePlate: string;
  supplierName: string | null;
  title: string;
  type: string;
  scheduledAt: string;
  status: string;
  estimatedCost: number | null;
};

export type AdminMaintenanceData = {
  generatedAt: string;
  currency: string;
  revisionRows: RevisionTrackingRow[];
  overdueCount: number;
  parts: PartsStockRow[];
  lowStockCount: number;
  suppliers: MaintenanceSupplierRow[];
  workOrders: MaintenanceWorkOrderRow[];
  upcomingSchedule: MaintenanceWorkOrderRow[];
  costByCategory: { label: string; amount: number }[];
};
