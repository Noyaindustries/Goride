import { AuditAction } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export function currentVatPeriodKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export async function isVatPeriodValidated(periodKey = currentVatPeriodKey()): Promise<boolean> {
  const rows = await prisma.auditLog.findMany({
    where: {
      action: AuditAction.admin_action,
      resource: "finance_vat",
      createdAt: { gte: new Date(`${periodKey}-01T00:00:00.000Z`) },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return rows.some((r) => {
    const meta = r.metadata as { type?: string; period?: string } | null;
    return meta?.type === "vat_period_validated" && meta.period === periodKey;
  });
}

export async function recordVatPeriodValidation(actorEmail: string, userId?: string) {
  const period = currentVatPeriodKey();
  await prisma.auditLog.create({
    data: {
      userId: userId ?? null,
      actorEmail,
      action: AuditAction.admin_action,
      resource: "finance_vat",
      resourceId: period,
      metadata: { type: "vat_period_validated", period },
      success: true,
    },
  });
  return period;
}
