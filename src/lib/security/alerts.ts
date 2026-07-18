import type { Prisma, SecurityAlertSeverity, SecurityAlertType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { notifySecurityAlert } from "@/lib/security/web-push";

export async function createSecurityAlert(input: {
  userId?: string;
  type: SecurityAlertType;
  severity?: SecurityAlertSeverity;
  title: string;
  message: string;
  latitude?: number;
  longitude?: number;
  metadata?: Record<string, unknown>;
}) {
  const severity = input.severity ?? "medium";
  const alert = await prisma.securityAlert.create({
    data: {
      userId: input.userId,
      type: input.type,
      severity,
      title: input.title,
      message: input.message,
      latitude: input.latitude,
      longitude: input.longitude,
      metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
    },
  });

  if (input.userId) {
    void notifySecurityAlert(input.userId, {
      title: input.title,
      message: input.message,
      severity,
      type: input.type,
    });
  }

  return alert;
}

export async function listSecurityAlerts(userId?: string, limit = 50) {
  return prisma.securityAlert.findMany({
    where: userId ? { userId } : undefined,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
