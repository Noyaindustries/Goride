import { IdentityStatus } from "@prisma/client";
import type { AdminPeriod } from "@/lib/admin-period";
import type { AdminOverviewData } from "@/lib/admin/types";
import { buildAdminDashboard } from "@/lib/admin/dashboard-data";
import { prisma } from "@/lib/prisma";

export async function buildAdminOverview(period: AdminPeriod): Promise<AdminOverviewData> {
  const [dashboard, pendingKyc, openSecurityAlerts, activePromos] = await Promise.all([
    buildAdminDashboard(period),
    prisma.user.count({ where: { identityStatus: IdentityStatus.en_cours } }),
    prisma.securityAlert.count({ where: { acknowledged: false } }),
    prisma.promoCampaign.count({ where: { isActive: true } }),
  ]);

  return {
    ...dashboard,
    modules: {
      pendingKyc,
      openSecurityAlerts,
      activePromos,
    },
  };
}
