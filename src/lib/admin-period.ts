export type AdminPeriod = "today" | "week" | "month";

export function periodStart(period: AdminPeriod): Date {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (period === "today") return start;
  if (period === "week") {
    start.setDate(start.getDate() - 7);
    return start;
  }
  start.setDate(start.getDate() - 30);
  return start;
}

export function periodLabel(period: AdminPeriod): string {
  if (period === "today") return "Aujourd'hui";
  if (period === "week") return "7 derniers jours";
  return "30 derniers jours";
}
