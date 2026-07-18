import type { AdminBookingRow, AdminFleetRow, AdminPaymentRow } from "@/components/admin/admin-types";

const DAY_LABELS_FR = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"] as const;

const ECONOMY_CATEGORIES = new Set(["economique", "compacte"]);
const PREMIUM_CATEGORIES = new Set(["suv", "premium", "luxe", "electrique"]);

const METHOD_LABELS: Record<string, string> = {
  carte: "Carte bancaire",
  wallet: "Portefeuille mobile",
  paypal: "PayPal",
  crypto: "Crypto",
  virement: "Virement",
  installment: "Plusieurs fois",
};

const METHOD_COLORS: Record<string, string> = {
  carte: "#f59e0b",
  wallet: "#F59E0B",
  paypal: "#003087",
  crypto: "#F7931A",
  virement: "#5F5E5A",
  installment: "#8B5CF6",
};

const CATEGORY_LABELS: Record<string, string> = {
  economique: "Économique",
  compacte: "Compacte",
  suv: "SUV",
  premium: "Premium",
  luxe: "Luxe",
  electrique: "Électrique",
};

export type PaymentBreakdownEntry = {
  method: string;
  label: string;
  pct: number;
  color: string;
};

export type PaymentChartStats = {
  successRate: number;
  weekTransactions: number;
  avgBasket: number;
};

export type AdminChartData = {
  reservations: {
    labels: string[];
    economique: number[];
    premium: number[];
  };
  revenue: {
    labels: string[];
    data: number[];
  };
  paymentMethods: {
    labels: string[];
    data: number[];
    colors: string[];
    breakdown: PaymentBreakdownEntry[];
    stats: PaymentChartStats;
  };
  maintenanceByCategory: {
    labels: string[];
    data: number[];
  };
};

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function lastNDays(n: number): Date[] {
  const today = startOfDay(new Date());
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (n - 1 - i));
    return d;
  });
}

function paymentDate(p: AdminPaymentRow): Date {
  return new Date(p.paidAt ?? p.createdAt);
}

export function buildAdminChartData(
  bookings: AdminBookingRow[],
  payments: AdminPaymentRow[],
  fleet: AdminFleetRow[],
): AdminChartData {
  const reservationDays = lastNDays(7);
  const economique = reservationDays.map((day) =>
    bookings.filter((b) => {
      const created = new Date(b.createdAt);
      return isSameDay(created, day) && ECONOMY_CATEGORIES.has(b.vehicleCategory);
    }).length,
  );
  const premium = reservationDays.map((day) =>
    bookings.filter((b) => {
      const created = new Date(b.createdAt);
      return isSameDay(created, day) && PREMIUM_CATEGORIES.has(b.vehicleCategory);
    }).length,
  );

  const revenueDays = lastNDays(30);
  const paidPayments = payments.filter((p) => p.status === "paye");
  const revenueData = revenueDays.map((day) => {
    const sum = paidPayments
      .filter((p) => isSameDay(paymentDate(p), day))
      .reduce((acc, p) => acc + p.amount, 0);
    return Math.round((sum / 1_000_000) * 100) / 100;
  });

  const paidTotal = paidPayments.reduce((acc, p) => acc + p.amount, 0) || 1;
  const methodTotals = new Map<string, number>();
  for (const p of paidPayments) {
    methodTotals.set(p.method, (methodTotals.get(p.method) ?? 0) + p.amount);
  }
  const breakdown: PaymentBreakdownEntry[] = [...methodTotals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([method, amount]) => ({
      method,
      label: METHOD_LABELS[method] ?? method,
      pct: Math.round((amount / paidTotal) * 1000) / 10,
      color: METHOD_COLORS[method] ?? "#6b7280",
    }));

  const weekStart = startOfDay(new Date());
  weekStart.setDate(weekStart.getDate() - 6);
  const weekPayments = payments.filter((p) => paymentDate(p) >= weekStart);
  const weekPaid = weekPayments.filter((p) => p.status === "paye");
  const weekFailed = weekPayments.filter((p) => p.status === "echoue");
  const weekSettled = weekPaid.length + weekFailed.length;
  const successRate =
    weekSettled > 0 ? Math.round((weekPaid.length / weekSettled) * 1000) / 10 : 100;
  const avgBasket =
    weekPaid.length > 0
      ? Math.round(weekPaid.reduce((acc, p) => acc + p.amount, 0) / weekPaid.length)
      : 0;

  const maintenanceFleet = fleet.filter(
    (v) => v.status === "maintenance" || v.status === "hors_service",
  );
  const categoryCounts = new Map<string, number>();
  for (const v of maintenanceFleet) {
    categoryCounts.set(v.category, (categoryCounts.get(v.category) ?? 0) + 1);
  }
  const maintEntries = [...categoryCounts.entries()].sort((a, b) => b[1] - a[1]);

  return {
    reservations: {
      labels: reservationDays.map((d) => DAY_LABELS_FR[d.getDay()]),
      economique,
      premium,
    },
    revenue: {
      labels: revenueDays.map(
        (d) => `${d.getDate()}/${String(d.getMonth() + 1).padStart(2, "0")}`,
      ),
      data: revenueData,
    },
    paymentMethods: {
      labels: breakdown.map((e) => e.label),
      data: breakdown.map((e) => e.pct),
      colors: breakdown.map((e) => e.color),
      breakdown,
      stats: {
        successRate,
        weekTransactions: weekPayments.length,
        avgBasket,
      },
    },
    maintenanceByCategory: {
      labels: maintEntries.map(([cat]) => CATEGORY_LABELS[cat] ?? cat),
      data: maintEntries.map(([, count]) => count * 1_500_000),
    },
  };
}
