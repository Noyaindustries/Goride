import type { AuditAction, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type AuditInput = {
  userId?: string | null;
  actorEmail?: string | null;
  action: AuditAction;
  resource?: string;
  resourceId?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
  success?: boolean;
};

export async function writeAuditLog(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: input.userId ?? undefined,
        actorEmail: input.actorEmail ?? undefined,
        action: input.action,
        resource: input.resource,
        resourceId: input.resourceId,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
        success: input.success ?? true,
      },
    });
  } catch (error) {
    console.error("[audit]", error);
  }
}

export async function listAuditLogs(options: {
  userId?: string;
  limit?: number;
  action?: AuditAction;
}) {
  return prisma.auditLog.findMany({
    where: {
      ...(options.userId ? { userId: options.userId } : {}),
      ...(options.action ? { action: options.action } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: options.limit ?? 100,
    include: { user: { select: { name: true, email: true } } },
  });
}
