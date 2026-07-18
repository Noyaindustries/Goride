import type { CalendarBlockSource } from "@prisma/client";
import { getVehicleCalendarView } from "@/lib/calendar/view";

export type OccupiedRange = {
  start: string;
  end: string;
  source?: CalendarBlockSource;
  label?: string | null;
};

export type VehicleCalendarMonth = {
  vehicleId: string;
  year: number;
  month: number;
  version: string;
  blockedDates: string[];
  occupiedRanges: OccupiedRange[];
  refreshedAt: string;
};

export async function getVehicleCalendarMonth(
  vehicleId: string,
  year: number,
  month: number,
): Promise<VehicleCalendarMonth> {
  const view = await getVehicleCalendarView(vehicleId, year, month);
  return {
    vehicleId: view.vehicleId,
    year: view.year,
    month: view.month,
    version: view.version,
    blockedDates: view.blockedDates,
    occupiedRanges: view.occupiedRanges.map((r) => ({
      start: r.start,
      end: r.end,
      source: r.source,
      label: r.label,
    })),
    refreshedAt: view.refreshedAt,
  };
}
