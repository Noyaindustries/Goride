import { CalendarBlockSource } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { syncVehicleCalendarBlocks, getCalendarVersion } from "@/lib/calendar/blocks";

export type CalendarDayStatus = "available" | "blocked" | "maintenance" | "fleet_hold" | "past";

export type CalendarDayCell = {
  date: string;
  status: CalendarDayStatus;
  sources: CalendarBlockSource[];
};

export type VehicleCalendarView = {
  vehicleId: string;
  year: number;
  month: number;
  version: string;
  days: CalendarDayCell[];
  blockedDates: string[];
  occupiedRanges: { start: string; end: string; source: CalendarBlockSource; label: string | null }[];
  refreshedAt: string;
};

function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function daysInMonth(year: number, month: number): string[] {
  const count = new Date(year, month, 0).getDate();
  const keys: string[] = [];
  for (let d = 1; d <= count; d++) {
    keys.push(
      `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
    );
  }
  return keys;
}

function blockCoversDay(
  block: { startAt: Date; endAt: Date },
  dateKey: string,
): boolean {
  const dayStart = new Date(`${dateKey}T00:00:00.000Z`);
  const dayEnd = new Date(`${dateKey}T23:59:59.999Z`);
  return block.startAt < dayEnd && block.endAt > dayStart;
}

export async function getVehicleCalendarView(
  vehicleId: string,
  year: number,
  month: number,
  options?: { sync?: boolean },
): Promise<VehicleCalendarView> {
  if (options?.sync !== false) {
    await syncVehicleCalendarBlocks(vehicleId);
  }

  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);

  const blocks = await prisma.calendarBlock.findMany({
    where: {
      vehicleId,
      startAt: { lte: monthEnd },
      endAt: { gte: monthStart },
    },
    orderBy: { startAt: "asc" },
  });

  const minToday = toDateKey(new Date());
  const dateKeys = daysInMonth(year, month);

  const days: CalendarDayCell[] = dateKeys.map((date) => {
    const matching = blocks.filter((b) => blockCoversDay(b, date));
    if (date < minToday) {
      return { date, status: "past", sources: [] };
    }
    if (matching.some((m) => m.source === CalendarBlockSource.fleet_hold)) {
      return {
        date,
        status: "fleet_hold",
        sources: matching.map((m) => m.source),
      };
    }
    if (matching.some((m) => m.source === CalendarBlockSource.maintenance)) {
      return {
        date,
        status: "maintenance",
        sources: matching.map((m) => m.source),
      };
    }
    if (matching.some((m) => m.source === CalendarBlockSource.booking)) {
      return {
        date,
        status: "blocked",
        sources: matching.map((m) => m.source),
      };
    }
    return { date, status: "available", sources: [] };
  });

  const blockedDates = days
    .filter((d) => d.status !== "available" && d.status !== "past")
    .map((d) => d.date);

  const version = await getCalendarVersion(vehicleId);

  return {
    vehicleId,
    year,
    month,
    version,
    days,
    blockedDates,
    occupiedRanges: blocks.map((b) => ({
      start: b.startAt.toISOString(),
      end: b.endAt.toISOString(),
      source: b.source,
      label: b.label,
    })),
    refreshedAt: new Date().toISOString(),
  };
}
