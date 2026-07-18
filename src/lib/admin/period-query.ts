import type { AdminPeriod } from "@/lib/admin-period";

export function parseAdminPeriod(value: string | null): AdminPeriod {
  if (value === "today" || value === "month") return value;
  return "week";
}
