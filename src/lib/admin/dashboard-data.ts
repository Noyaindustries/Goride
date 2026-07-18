import {
  BookingStatus,
  PaymentStatus,
  VehicleStatus,
} from "@prisma/client";
import { bookingRequiresAdminApproval } from "@/lib/booking/admin-validation";
import type { AdminPeriod } from "@/lib/admin-period";
import { periodStart } from "@/lib/admin-period";
import { DEFAULT_CURRENCY } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import type {
  AdminAlert,
  AdminDashboardData,
  AdminTimelineItem,
  AgencyPerformanceRow,
  FleetStatusBreakdown,
} from "@/lib/admin/types";
import { agencyLabel } from "@/lib/public/brand";
import { prisma } from "@/lib/prisma";
import {
  findBookingsWithSafeRelations,
  findPaymentsWithSafeBooking,
} from "@/lib/admin/safe-booking-queries";

const ECONOMY_CATEGORIES = new Set(["citadine", "berline", "suv", "utilitaire"]);
const PREMIUM_CATEGORIES = new Set(["premium", "luxe", "sport"]);

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function buildAdminDashboard(period: AdminPeriod): Promise<AdminDashboardData> {
  const since = periodStart(period);
  const now = new Date();

  const [vehicles, bookings, payments, reminders, securityAlerts] = await Promise.all([
    prisma.vehicle.findMany(),
    findBookingsWithSafeRelations({
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    findPaymentsWithSafeBooking({
      where: { status: PaymentStatus.paye },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.maintenanceReminder.findMany({
      where: { completedAt: null },
      include: { vehicle: true },
    }),
    prisma.securityAlert.findMany({
      where: { acknowledged: false },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const currency = DEFAULT_CURRENCY;
  const occupiedStatuses: VehicleStatus[] = [VehicleStatus.reserve, VehicleStatus.en_location];
  const occupiedCount = vehicles.filter((v) => occupiedStatuses.includes(v.status)).length;
  const occupancyRate =
    vehicles.length > 0 ? Math.round((occupiedCount / vehicles.length) * 1000) / 10 : 0;

  const periodBookings = bookings.filter((b) => b.createdAt >= since);
  const periodPayments = payments.filter(
    (p) => (p.paidAt ?? p.createdAt) >= since,
  );
  const periodRevenue = periodPayments.reduce((s, p) => s + p.amount, 0);

  const alerts: AdminAlert[] = [];

  const pendingBookings = bookings.filter((b) => bookingRequiresAdminApproval(b));
  if (pendingBookings.length > 0) {
    alerts.push({
      id: "pending-bookings",
      severity: "warning",
      title: `${pendingBookings.length} réservation(s) à valider`,
      description: "Validez la demande avant que le client puisse régler l'acompte.",
      href: "#bookings",
    });
  }

  const maintenanceVehicles = vehicles.filter(
    (v) => v.status === VehicleStatus.maintenance || v.status === VehicleStatus.hors_service,
  );
  if (maintenanceVehicles.length > 0) {
    alerts.push({
      id: "maintenance-fleet",
      severity: "danger",
      title: `${maintenanceVehicles.length} véhicule(s) indisponible(s)`,
      description: "Maintenance ou hors service — impact sur la disponibilité.",
      href: "#maintenance",
    });
  }

  const overdueReminders = reminders.filter((r) => {
    const v = r.vehicle;
    if (r.dueAtDate && r.dueAtDate < now) return true;
    if (r.dueAtKm != null && v.mileage >= r.dueAtKm) return true;
    if (v.nextServiceKm != null && v.mileage >= v.nextServiceKm) return true;
    return false;
  });
  if (overdueReminders.length > 0) {
    alerts.push({
      id: "revision-overdue",
      severity: "warning",
      title: `${overdueReminders.length} révision(s) en retard`,
      description: "Planifier une intervention avant remise en location.",
      href: "#maintenance",
    });
  }

  const failedPayments = await prisma.payment.count({
    where: { status: PaymentStatus.echoue, createdAt: { gte: since } },
  });
  if (failedPayments > 0) {
    alerts.push({
      id: "failed-payments",
      severity: "danger",
      title: `${failedPayments} paiement(s) échoué(s)`,
      description: "Sur la période sélectionnée — relance client conseillée.",
      href: "#finance",
    });
  }

  for (const sa of securityAlerts.slice(0, 3)) {
    alerts.push({
      id: `sec-${sa.id}`,
      severity: sa.severity === "critical" || sa.severity === "high" ? "danger" : "warning",
      title: sa.title,
      description: sa.message,
      href: "#security",
    });
  }

  if (periodPayments.length > 0) {
    alerts.push({
      id: "reconciliation-ok",
      severity: "success",
      title: "Rapprochement bancaire à jour",
      description: `${periodPayments.length} encaissement(s) rapprochés sur la période.`,
    });
  }

  const fleetCities = [...new Set(vehicles.map((v) => v.city))];
  const agencyRows: AgencyPerformanceRow[] = fleetCities.map((city) => {
    const cityVehicles = vehicles.filter((v) => v.city === city);
    const cityBookings = bookings.filter(
      (b) => b.vehicle.city === city && b.createdAt >= since,
    );
    const cityPayments = payments.filter((p) => {
      const b = bookings.find((bk) => bk.id === p.bookingId);
      return b?.vehicle.city === city && (p.paidAt ?? p.createdAt) >= since;
    });
    const occ =
      cityVehicles.length > 0
        ? Math.round(
            (cityVehicles.filter((v) => occupiedStatuses.includes(v.status)).length /
              cityVehicles.length) *
              1000,
          ) / 10
        : 0;
    return {
      id: city,
      name: agencyLabel(city),
      city,
      isActive: true,
      vehicleCount: cityVehicles.length,
      bookingsCount: cityBookings.length,
      occupancyRate: occ,
      revenue: cityPayments.reduce((s, p) => s + p.amount, 0),
      activeBookings: bookings.filter(
        (b) =>
          b.vehicle.city === city &&
          (b.status === BookingStatus.en_cours || b.status === BookingStatus.confirmee),
      ).length,
    };
  });

  const dayLabels = new Map<string, string>();
  const trendEco = new Map<string, number>();
  const trendPrem = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const k = dayKey(d);
    dayLabels.set(k, d.toLocaleDateString("fr-FR", { weekday: "short" }));
    trendEco.set(k, 0);
    trendPrem.set(k, 0);
  }
  for (const b of bookings) {
    const k = dayKey(b.createdAt);
    if (!trendEco.has(k)) continue;
    const cat = b.vehicle.category;
    if (PREMIUM_CATEGORIES.has(cat)) {
      trendPrem.set(k, (trendPrem.get(k) ?? 0) + 1);
    } else if (ECONOMY_CATEGORIES.has(cat)) {
      trendEco.set(k, (trendEco.get(k) ?? 0) + 1);
    } else {
      trendEco.set(k, (trendEco.get(k) ?? 0) + 1);
    }
  }
  const reservationTrend = [...dayLabels.entries()].map(([k, label]) => ({
    label,
    economique: trendEco.get(k) ?? 0,
    premium: trendPrem.get(k) ?? 0,
  }));

  const revenueByDay = new Map<string, number>();
  for (const k of dayLabels.keys()) revenueByDay.set(k, 0);
  for (const p of payments) {
    const k = dayKey(p.paidAt ?? p.createdAt);
    if (!revenueByDay.has(k)) continue;
    revenueByDay.set(k, (revenueByDay.get(k) ?? 0) + p.amount);
  }
  const revenueTrend = [...dayLabels.entries()].map(([k, label]) => ({
    label,
    amount: revenueByDay.get(k) ?? 0,
  }));

  const fleetByStatus: FleetStatusBreakdown = {
    disponible: vehicles.filter((v) => v.status === VehicleStatus.disponible).length,
    reserve: vehicles.filter((v) => v.status === VehicleStatus.reserve).length,
    en_location: vehicles.filter((v) => v.status === VehicleStatus.en_location).length,
    maintenance: vehicles.filter((v) => v.status === VehicleStatus.maintenance).length,
    hors_service: vehicles.filter((v) => v.status === VehicleStatus.hors_service).length,
  };

  const timeline: AdminTimelineItem[] = [];

  for (const b of bookings.slice(0, 8)) {
    timeline.push({
      id: `b-${b.id}`,
      kind: "booking",
      title: `Réservation ${b.status}`,
      description: `${b.user.name ?? b.user.email} — ${b.vehicle.brand} ${b.vehicle.model}`,
      at: b.createdAt.toISOString(),
    });
  }
  for (const p of payments.slice(0, 5)) {
    timeline.push({
      id: `p-${p.id}`,
      kind: "payment",
      title: `Paiement ${p.status}`,
      description: `${p.booking.user.name ?? "Client"} — ${formatPrice(p.amount, currency)}`,
      at: (p.paidAt ?? p.createdAt).toISOString(),
    });
  }
  timeline.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return {
    generatedAt: now.toISOString(),
    period,
    currency,
    operations: {
      totalVehicles: vehicles.length,
      availableVehicles: vehicles.filter((v) => v.status === VehicleStatus.disponible).length,
      activeRentals: bookings.filter((b) => b.status === BookingStatus.en_cours).length,
      pendingBookings: pendingBookings.length,
      maintenanceVehicles: maintenanceVehicles.length,
      occupancyRate,
      periodRevenue,
      periodBookings: periodBookings.length,
      agencyCount: fleetCities.length,
    },
    alerts,
    timeline: timeline.slice(0, 12),
    agencies: agencyRows.sort((a, b) => b.revenue - a.revenue),
    reservationTrend,
    revenueTrend,
    fleetByStatus,
  };
}
