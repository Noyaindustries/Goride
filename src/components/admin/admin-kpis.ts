import { formatAdminFinancePrice } from "@/lib/admin/finance-currency";
import { DEFAULT_CURRENCY } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import type { AdminDashboardData } from "@/lib/admin/types";
import type { AdminFinanceData } from "@/lib/admin/types";
import type { AdminMaintenanceData } from "@/lib/admin/types";
import type { AdminOverviewData } from "@/lib/admin/types";
import type { AdminInboxPayload } from "@/lib/admin/inbox-data";
import type { AdminHrPayload } from "@/lib/admin/hr-data";
import {
  isCampaignExpired,
  isCampaignExpiringSoon,
  isCampaignQuotaFull,
} from "@/lib/admin/promotions-panel-data";
import type {
  AdminAgencyRow,
  AdminBookingRow,
  AdminFleetRow,
  AdminPromoCampaignRow,
  AdminStats,
  AdminUserRow,
} from "./admin-types";
import { buildFleetKpis as fleetKpisFromData } from "@/lib/admin/fleet-panel-data";
import type { KpiCard } from "./admin-data";
import { periodLabel, type AdminPeriod } from "@/lib/admin-period";

export function buildOverviewOpsKpis(
  overview: AdminOverviewData,
  period: AdminPeriod,
): KpiCard[] {
  const ops = overview.operations;
  const mod = overview.modules;
  const alertCount = overview.alerts.length;

  return [
    {
      icon: "gold",
      value: `${ops.occupancyRate}%`,
      label: "Taux d'occupation",
      delta: `${ops.activeRentals} location(s) en cours`,
      deltaType: ops.occupancyRate >= 50 ? "up" : "flat",
    },
    {
      icon: "success",
      value: String(ops.periodBookings),
      label: `Réservations (${periodLabel(period)})`,
      delta: `${ops.pendingBookings} à valider`,
      deltaType: ops.pendingBookings > 0 ? "down" : "up",
    },
    {
      icon: "warning",
      value: String(alertCount),
      label: "Alertes actives",
      delta: `${mod.pendingKyc} KYC · ${mod.openSecurityAlerts} sécurité`,
      deltaType: alertCount > 0 ? "down" : "up",
    },
    {
      icon: "info",
      value: formatPrice(ops.periodRevenue, DEFAULT_CURRENCY),
      label: `CA (${periodLabel(period)})`,
      delta: `${ops.availableVehicles}/${ops.totalVehicles} véh. disponibles`,
      deltaType: "up",
    },
  ];
}

export function buildOverviewKpis(stats: AdminStats, period: AdminPeriod): KpiCard[] {
  return [
    {
      icon: "gold",
      value: String(stats.totalVehicles),
      label: "Véhicules enregistrés",
      delta: `${stats.availableVehicles} disponibles`,
      deltaType: "flat",
    },
    {
      icon: "success",
      value: String(stats.periodBookings),
      label: `Réservations (${periodLabel(period)})`,
      delta: `${stats.pendingBookings} en attente`,
      deltaType: stats.pendingBookings > 0 ? "up" : "flat",
    },
    {
      icon: "warning",
      value: String(stats.totalUsers),
      label: "Clients inscrits",
      delta: `${stats.activeRentals} locations actives`,
      deltaType: "flat",
    },
    {
      icon: "info",
      value: formatPrice(stats.periodRevenue, DEFAULT_CURRENCY),
      label: `Revenus (${periodLabel(period)})`,
      delta: `Total ${formatPrice(stats.totalRevenue, DEFAULT_CURRENCY)}`,
      deltaType: "up",
    },
  ];
}

export function buildFinanceKpis(
  payments: { status: string; amount: number; currency?: string }[],
): KpiCard[] {
  const paid = payments.filter((p) => p.status === "paye");
  const pending = payments.filter((p) => p.status === "en_attente");
  const failed = payments.filter((p) => p.status === "echoue");
  const sum = (rows: typeof payments) => rows.reduce((s, p) => s + p.amount, 0);
  return [
    {
      icon: "gold",
      value: formatAdminFinancePrice(sum(paid), DEFAULT_CURRENCY),
      label: "Encaissements totaux",
      delta: `${paid.length} paiements`,
      deltaType: "up",
    },
    {
      icon: "warning",
      value: formatAdminFinancePrice(sum(pending), DEFAULT_CURRENCY),
      label: "En attente",
      delta: `${pending.length} transactions`,
      deltaType: "flat",
    },
    {
      icon: "danger",
      value: formatAdminFinancePrice(sum(failed), DEFAULT_CURRENCY),
      label: "Échoués",
      delta: `${failed.length} dossiers`,
      deltaType: failed.length > 0 ? "down" : "flat",
    },
    {
      icon: "success",
      value:
        paid.length > 0
          ? formatAdminFinancePrice(sum(paid) / paid.length, DEFAULT_CURRENCY)
          : "—",
      label: "Panier moyen",
      delta: "Paiements réussis",
      deltaType: "flat",
    },
  ];
}

export function buildDashboardKpis(
  _stats: AdminStats,
  dashboard: AdminDashboardData,
  period: AdminPeriod,
): KpiCard[] {
  const ops = dashboard.operations;
  const fleet = dashboard.fleetByStatus;
  return [
    {
      icon: "gold",
      value: `${ops.occupancyRate}%`,
      label: "Taux d'occupation",
      delta: `${ops.activeRentals} location(s) en cours`,
      deltaType: ops.occupancyRate >= 50 ? "up" : "flat",
    },
    {
      icon: "success",
      value: String(ops.periodBookings),
      label: `Réservations (${periodLabel(period)})`,
      delta: `${ops.pendingBookings} à valider`,
      deltaType: ops.pendingBookings > 0 ? "down" : "up",
    },
    {
      icon: "info",
      value: formatPrice(ops.periodRevenue, DEFAULT_CURRENCY),
      label: `CA encaissé (${periodLabel(period)})`,
      delta: `${ops.agencyCount} ville(s) actives`,
      deltaType: ops.periodRevenue > 0 ? "up" : "flat",
    },
    {
      icon: "success",
      value: String(fleet.disponible),
      label: "Véhicules disponibles",
      delta: `${ops.totalVehicles} au parc`,
      deltaType: fleet.disponible > 0 ? "up" : "flat",
    },
    {
      icon: "warning",
      value: String(dashboard.alerts.length),
      label: "Alertes actives",
      delta: `${ops.maintenanceVehicles} en maintenance`,
      deltaType: dashboard.alerts.length > 0 ? "down" : "up",
    },
    {
      icon: "danger",
      value: String(fleet.hors_service + fleet.maintenance),
      label: "Indisponibles",
      delta: `${fleet.reserve} réservé(s) · ${fleet.en_location} en location`,
      deltaType: fleet.hors_service > 0 ? "down" : "flat",
    },
  ];
}

export function buildFinanceOpsKpis(data: AdminFinanceData): KpiCard[] {
  const revenue = data.accounting[0]?.amount ?? 0;
  return [
    {
      icon: "gold",
      value: formatAdminFinancePrice(revenue),
      label: "Produits d'exploitation",
      delta: `Marge ${data.marginPercent}%`,
      deltaType: data.marginPercent >= 0 ? "up" : "down",
    },
    {
      icon: "success",
      value: formatAdminFinancePrice(data.treasury.balance),
      label: "Trésorerie estimée",
      delta: `Entrées ${formatAdminFinancePrice(data.treasury.cashIn)}`,
      deltaType: "flat",
    },
    {
      icon: "info",
      value: `${data.reconciliation.matchedRate}%`,
      label: "Rapprochement bancaire",
      delta: `${data.reconciliation.unmatchedCount} écart(s)`,
      deltaType: data.reconciliation.unmatchedCount === 0 ? "up" : "down",
    },
    {
      icon: "warning",
      value: formatAdminFinancePrice(data.vat.netPayable),
      label: "TVA nette à reverser",
      delta: data.vat.periodLabel,
      deltaType: "flat",
    },
  ];
}

export function buildMaintenanceOpsKpis(data: AdminMaintenanceData): KpiCard[] {
  return [
    {
      icon: "danger",
      value: String(data.overdueCount),
      label: "Révisions urgentes",
      delta: "Retard ou immobilisé",
      deltaType: data.overdueCount > 0 ? "down" : "flat",
    },
    {
      icon: "warning",
      value: String(data.lowStockCount),
      label: "Stock pièces faible",
      delta: `${data.parts.length} références`,
      deltaType: data.lowStockCount > 0 ? "down" : "flat",
    },
    {
      icon: "info",
      value: String(data.upcomingSchedule.length),
      label: "Interventions (7j)",
      delta: "Planning préventif",
      deltaType: "flat",
    },
    {
      icon: "gold",
      value: String(data.suppliers.filter((s) => s.isActive).length),
      label: "Fournisseurs actifs",
      delta: `${data.workOrders.length} ordres de travail`,
      deltaType: "flat",
    },
  ];
}

export function buildClientsKpis(users: AdminUserRow[]): KpiCard[] {
  const verified = users.filter((u) => u.identityStatus === "verifie").length;
  const pending = users.filter((u) => u.identityStatus === "en_cours").length;
  const admins = users.filter((u) => u.role === "admin").length;

  return [
    {
      icon: "gold",
      value: String(users.length),
      label: "Comptes clients",
      delta: `${admins} administrateur(s)`,
      deltaType: "flat",
    },
    {
      icon: "success",
      value: String(verified),
      label: "Identité vérifiée",
      delta: pending > 0 ? `${pending} en revue` : "À jour",
      deltaType: pending > 0 ? "down" : "up",
    },
    {
      icon: "warning",
      value: String(pending),
      label: "KYC en attente",
      delta: "Revue manuelle",
      deltaType: pending > 0 ? "down" : "flat",
    },
    {
      icon: "info",
      value: String(users.filter((u) => u.bookingsCount > 0).length),
      label: "Avec réservation",
      delta: "Clients actifs",
      deltaType: "up",
    },
  ];
}

export function buildIdentityKpis(
  rows: {
    status: string;
    overallScore: number | null;
    reviewedByAdmin: boolean;
  }[],
): KpiCard[] {
  const pending = rows.filter((r) => r.status === "en_cours");
  const verified = rows.filter((r) => r.status === "verifie");
  const rejected = rows.filter((r) => r.status === "rejete");
  const scored = rows.filter((r) => r.overallScore != null);
  const avgScore =
    scored.length > 0
      ? scored.reduce((s, r) => s + (r.overallScore ?? 0), 0) / scored.length
      : null;

  return [
    {
      icon: "gold",
      value: String(rows.length),
      label: "Dossiers KYC",
      delta: `${pending.length} en revue`,
      deltaType: pending.length > 0 ? "down" : "flat",
    },
    {
      icon: "success",
      value: String(verified.length),
      label: "Validés",
      delta: "Identité confirmée",
      deltaType: "up",
    },
    {
      icon: "warning",
      value: String(pending.filter((r) => !r.reviewedByAdmin).length),
      label: "À traiter",
      delta: `${pending.length} dossier(s) ouvert(s)`,
      deltaType: pending.length > 0 ? "down" : "flat",
    },
    {
      icon: "danger",
      value: String(rejected.length),
      label: "Refusés",
      delta: avgScore != null ? `Score moy. ${Math.round(avgScore * 100)}%` : "Confiance OCR",
      deltaType: rejected.length > 0 ? "down" : "flat",
    },
  ];
}

export function buildPromotionsKpis(campaigns: AdminPromoCampaignRow[]): KpiCard[] {
  const activeCount = campaigns.filter((c) => c.isActive && !isCampaignExpired(c)).length;
  const redemptions = campaigns.reduce((s, c) => s + c.redemptionCount, 0);
  const expiring = campaigns.filter((c) => isCampaignExpiringSoon(c)).length;
  const quotaFull = campaigns.filter((c) => isCampaignQuotaFull(c)).length;

  return [
    {
      icon: "gold",
      value: String(campaigns.length),
      label: "Campagnes",
      delta: `${activeCount} actives`,
      deltaType: "flat",
    },
    {
      icon: "success",
      value: String(redemptions),
      label: "Utilisations",
      delta: "Codes appliqués",
      deltaType: "up",
    },
    {
      icon: "warning",
      value: String(expiring),
      label: "Expire bientôt",
      delta: expiring > 0 ? "Sous 7 jours" : "Rien d'urgent",
      deltaType: expiring > 0 ? "down" : "flat",
    },
    {
      icon: "danger",
      value: String(quotaFull),
      label: "Quota atteint",
      delta: quotaFull > 0 ? "Plafond utilisé" : "Capacité OK",
      deltaType: quotaFull > 0 ? "down" : "up",
    },
  ];
}

export function buildBookingsKpis(bookings: AdminBookingRow[]): KpiCard[] {
  const toValidate = bookings.filter((b) => b.needsAdminValidation).length;
  const pending = bookings.filter((b) => b.status === "en_attente").length;
  const active = bookings.filter((b) => b.status === "en_cours" || b.status === "confirmee").length;
  const revenue = bookings
    .filter((b) => b.status !== "annulee")
    .reduce((s, b) => s + b.totalPrice, 0);

  return [
    {
      icon: "gold",
      value: String(bookings.length),
      label: "Réservations totales",
      delta: `${active} en cours / confirmées`,
      deltaType: "flat",
    },
    {
      icon: "warning",
      value: String(toValidate > 0 ? toValidate : pending),
      label: toValidate > 0 ? "À valider" : "En attente",
      delta: toValidate > 0 ? `${pending} en attente au total` : "Paiement ou traitement",
      deltaType: toValidate > 0 || pending > 0 ? "down" : "flat",
    },
    {
      icon: "success",
      value: String(bookings.filter((b) => b.status === "terminee").length),
      label: "Terminées",
      delta: `${bookings.filter((b) => b.status === "annulee").length} annulées`,
      deltaType: "flat",
    },
    {
      icon: "info",
      value: formatPrice(revenue, DEFAULT_CURRENCY),
      label: "Volume réservé",
      delta: "Hors annulations",
      deltaType: "up",
    },
  ];
}

export function buildHrKpis(data: AdminHrPayload): KpiCard[] {
  const completed = data.missions.filter((m) => m.status === "terminee").length;
  const available = data.chauffeurs.filter((c) => c.onlineStatus === "available").length;

  return [
    {
      icon: "info",
      value: String(data.counts.chauffeursTotal),
      label: "Chauffeurs GoRide",
      delta: `${available} disponible(s) · ${data.counts.chauffeursOnline} en ligne`,
      deltaType: "flat",
    },
    {
      icon: "warning",
      value: String(data.counts.pendingAssignments),
      label: "À assigner",
      delta: data.counts.pendingAssignments > 0 ? "Action requise" : "File vide",
      deltaType: data.counts.pendingAssignments > 0 ? "down" : "up",
    },
    {
      icon: "success",
      value: String(data.counts.activeMissions),
      label: "Missions actives",
      delta: `${completed} terminée(s) récentes`,
      deltaType: "flat",
    },
    {
      icon: "gold",
      value: String(data.missions.length),
      label: "Missions suivies",
      delta: "Historique & planification",
      deltaType: "flat",
    },
  ];
}

export function buildInboxKpis(data: AdminInboxPayload): KpiCard[] {
  const c = data.counts;
  return [
    {
      icon: "warning",
      value: String(c.totalAttention),
      label: "À traiter",
      delta: `${c.contactNew} contact · ${c.supportOpen} chat · ${c.gdprPending} RGPD`,
      deltaType: c.totalAttention > 0 ? "down" : "up",
    },
    {
      icon: "gold",
      value: String(data.contactLeads.length),
      label: "Demandes contact",
      delta: `${data.contactLeads.filter((l) => l.status === "closed").length} closes`,
      deltaType: "flat",
    },
    {
      icon: "info",
      value: String(data.supportThreads.length),
      label: "Conversations",
      delta: `${c.supportOpen} ouverte(s)`,
      deltaType: c.supportOpen > 0 ? "down" : "flat",
    },
    {
      icon: "success",
      value: String(c.alertsActive),
      label: "Alertes véhicules",
      delta: "Recherche de disponibilité",
      deltaType: "flat",
    },
  ];
}

export function buildBookingsPeriodKpis(
  periodBookings: AdminBookingRow[],
  allBookings: AdminBookingRow[],
  period: AdminPeriod,
): KpiCard[] {
  const toValidate = periodBookings.filter((b) => b.needsAdminValidation).length;
  const inProgress = allBookings.filter((b) => b.status === "en_cours").length;
  const upcoming = allBookings.filter((b) => b.status === "confirmee").length;
  const revenue = periodBookings
    .filter((b) => b.status !== "annulee")
    .reduce((s, b) => s + b.totalPrice, 0);
  const cancelled = periodBookings.filter((b) => b.status === "annulee").length;

  return [
    {
      icon: "gold",
      value: String(periodBookings.length),
      label: `Créées (${periodLabel(period)})`,
      delta: `${inProgress} location(s) active(s)`,
      deltaType: "flat",
    },
    {
      icon: "warning",
      value: String(toValidate),
      label: "À valider",
      delta: toValidate > 0 ? "Action requise" : "File vide",
      deltaType: toValidate > 0 ? "down" : "up",
    },
    {
      icon: "success",
      value: String(upcoming),
      label: "Confirmées à venir",
      delta: `${periodBookings.filter((b) => b.status === "terminee").length} terminées sur la période`,
      deltaType: "flat",
    },
    {
      icon: "info",
      value: formatPrice(revenue, DEFAULT_CURRENCY),
      label: "Volume période",
      delta: cancelled > 0 ? `${cancelled} annulation(s)` : "Hors annulations",
      deltaType: cancelled > 0 ? "down" : "up",
    },
  ];
}

export function buildAgenciesKpis(agencies: AdminAgencyRow[]): KpiCard[] {
  const active = agencies.filter((a) => a.isActive).length;
  const vehicles = agencies.reduce((s, a) => s + a.vehicleCount, 0);
  const rentals = agencies.reduce((s, a) => s + a.activeBookings, 0);

  return [
    {
      icon: "gold",
      value: String(agencies.length),
      label: "Agences",
      delta: `${active} actives`,
      deltaType: "flat",
    },
    {
      icon: "success",
      value: String(vehicles),
      label: "Véhicules rattachés",
      delta: "Inventaire multi-sites",
      deltaType: "up",
    },
    {
      icon: "info",
      value: String(rentals),
      label: "Locations actives",
      delta: "Toutes agences",
      deltaType: "flat",
    },
    {
      icon: "warning",
      value: String(agencies.length - active),
      label: "Agences inactives",
      delta: active === agencies.length ? "Réseau complet" : "À réactiver",
      deltaType: agencies.length - active > 0 ? "down" : "up",
    },
  ];
}

export function buildFleetPanelKpis(stats: AdminStats | null, fleet: AdminFleetRow[]): KpiCard[] {
  const f = fleetKpisFromData(stats, fleet);

  return [
    {
      icon: "gold",
      value: String(f.total),
      label: "Véhicules inventoriés",
      delta: `${f.disponible} disponible(s) · ${f.enCirculation} en circulation`,
      deltaType: "flat",
    },
    {
      icon: "success",
      value: `${f.availability}%`,
      label: "Disponibilité",
      delta: `Occupation ${f.occupancy}%`,
      deltaType: f.availability >= 40 ? "up" : "down",
    },
    {
      icon: "warning",
      value: String(f.pendingHost),
      label: "Annonces hôtes",
      delta: f.pendingHost > 0 ? "Modération requise" : "File vide",
      deltaType: f.pendingHost > 0 ? "down" : "up",
    },
    {
      icon: "info",
      value: String(f.maintenance),
      label: "Indisponibles",
      delta: "Maintenance + hors service",
      deltaType: f.maintenance > 0 ? "down" : "up",
    },
  ];
}

export function buildMaintenanceKpis(stats: AdminStats, fleet: { status: string; mileage: number }[]): KpiCard[] {
  const maintenance = fleet.filter((v) => v.status === "maintenance");
  const highMileage = fleet.filter((v) => v.mileage >= 80_000);
  const availability =
    stats.totalVehicles > 0
      ? Math.round((stats.availableVehicles / stats.totalVehicles) * 1000) / 10
      : 0;

  return [
    {
      icon: "warning",
      value: String(maintenance.length),
      label: "En maintenance",
      delta: "Action requise",
      deltaType: maintenance.length > 0 ? "down" : "flat",
    },
    {
      icon: "info",
      value: String(highMileage.length),
      label: "Révision kilométrique",
      delta: "≥ 80 000 km",
      deltaType: "flat",
    },
    {
      icon: "success",
      value: `${availability}%`,
      label: "Disponibilité flotte",
      delta: `Occupation ${stats.occupancyRate}%`,
      deltaType: "up",
    },
    {
      icon: "gold",
      value: String(stats.maintenanceVehicles),
      label: "Véhicules indisponibles",
      delta: "Maintenance + hors service",
      deltaType: "flat",
    },
  ];
}

export function bookingStatusBadgeClass(status: string): string {
  if (status === "confirmee" || status === "en_cours" || status === "terminee") return "active";
  if (status === "en_attente") return "pending";
  if (status === "annulee") return "danger";
  return "pending";
}

export function vehicleStatusBadgeClass(status: string): string {
  if (status === "disponible") return "active";
  if (status === "maintenance" || status === "hors_service") return "danger";
  return "pending";
}

export function paymentStatusBadgeClass(status: string): string {
  if (status === "paye") return "active";
  if (status === "echoue" || status === "rembourse") return "danger";
  return "pending";
}
