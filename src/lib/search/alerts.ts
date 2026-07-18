import { AvailabilityAlertStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { runSmartSearch } from "@/lib/search/engine";
import { alertToSearchFilters, pushAvailabilityAlertMatch } from "@/lib/search/alert-notify";

export type AlertCheckResult = {
  notifiedIds: string[];
  push: { sent: number; failed: number };
};

export async function checkAndNotifyAlerts(userId: string): Promise<AlertCheckResult> {
  const alerts = await prisma.availabilityAlert.findMany({
    where: { userId, status: AvailabilityAlertStatus.active },
  });

  const notifiedIds: string[] = [];
  let pushSent = 0;
  let pushFailed = 0;

  for (const alert of alerts) {
    const filters = alertToSearchFilters(alert);
    const { vehicles } = await runSmartSearch(filters);

    if (vehicles.length > 0) {
      await prisma.availabilityAlert.update({
        where: { id: alert.id },
        data: {
          status: AvailabilityAlertStatus.notified,
          notifiedAt: new Date(),
        },
      });
      notifiedIds.push(alert.id);

      const push = await pushAvailabilityAlertMatch(userId, alert, vehicles.length);
      pushSent += push.sent;
      pushFailed += push.failed;
    }
  }

  return { notifiedIds, push: { sent: pushSent, failed: pushFailed } };
}

export async function processAllActiveAvailabilityAlerts(): Promise<{
  usersProcessed: number;
  totalNotified: number;
  push: { sent: number; failed: number };
}> {
  const rows = await prisma.availabilityAlert.findMany({
    where: { status: AvailabilityAlertStatus.active },
    select: { userId: true },
    distinct: ["userId"],
  });

  let totalNotified = 0;
  let pushSent = 0;
  let pushFailed = 0;

  for (const { userId } of rows) {
    const result = await checkAndNotifyAlerts(userId);
    totalNotified += result.notifiedIds.length;
    pushSent += result.push.sent;
    pushFailed += result.push.failed;
  }

  return {
    usersProcessed: rows.length,
    totalNotified,
    push: { sent: pushSent, failed: pushFailed },
  };
}
