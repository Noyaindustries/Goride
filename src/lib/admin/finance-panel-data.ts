import type { AdminPaymentRow } from "@/components/admin/admin-types";
import type { AdminFinanceData } from "@/lib/admin/types";
import { formatAdminFinancePrice } from "@/lib/admin/finance-currency";
import { formatDate } from "@/lib/format";

export type PaymentStatusFilter = "all" | "paye" | "en_attente" | "echoue" | "rembourse";
export type PaymentMethodFilter =
  | "all"
  | "carte"
  | "wallet"
  | "paypal"
  | "crypto"
  | "virement"
  | "installment";

export type PaymentQuickFilter =
  | "all"
  | "paid"
  | "pending"
  | "failed"
  | "week"
  | "high_amount";

export type PaymentSortKey = "createdAt" | "amount" | "customer" | "method";

export const PAYMENT_STATUS_FILTERS: { id: PaymentStatusFilter; label: string }[] = [
  { id: "all", label: "Tous statuts" },
  { id: "paye", label: "Payés" },
  { id: "en_attente", label: "En attente" },
  { id: "echoue", label: "Échoués" },
  { id: "rembourse", label: "Remboursés" },
];

export const PAYMENT_METHOD_FILTERS: { id: PaymentMethodFilter; label: string }[] = [
  { id: "all", label: "Tous modes" },
  { id: "carte", label: "Carte" },
  { id: "wallet", label: "Mobile" },
  { id: "virement", label: "Virement" },
  { id: "installment", label: "Échelonné" },
  { id: "paypal", label: "PayPal" },
  { id: "crypto", label: "Crypto" },
];

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  paye: "Payé",
  en_attente: "En attente",
  echoue: "Échoué",
  rembourse: "Remboursé",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  carte: "Carte bancaire",
  wallet: "Portefeuille mobile",
  paypal: "PayPal",
  crypto: "Crypto",
  virement: "Virement",
  installment: "Plusieurs fois",
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const HIGH_AMOUNT_FCFA = 75_000;

export function paymentMethodLabel(method: string): string {
  return PAYMENT_METHOD_LABELS[method] ?? method;
}

export function paymentStatusLabel(status: string): string {
  return PAYMENT_STATUS_LABELS[status] ?? status;
}

export function countFinanceFilters(payments: AdminPaymentRow[]) {
  const now = Date.now();
  return {
    all: payments.length,
    paye: payments.filter((p) => p.status === "paye").length,
    en_attente: payments.filter((p) => p.status === "en_attente").length,
    echoue: payments.filter((p) => p.status === "echoue").length,
    rembourse: payments.filter((p) => p.status === "rembourse").length,
    paid: payments.filter((p) => p.status === "paye").length,
    pending: payments.filter((p) => p.status === "en_attente").length,
    failed: payments.filter((p) => p.status === "echoue").length,
    week: payments.filter((p) => now - new Date(p.createdAt).getTime() <= WEEK_MS).length,
    high_amount: payments.filter((p) => p.amount >= HIGH_AMOUNT_FCFA).length,
    carte: payments.filter((p) => p.method === "carte").length,
    wallet: payments.filter((p) => p.method === "wallet").length,
    virement: payments.filter((p) => p.method === "virement").length,
    installment: payments.filter((p) => p.method === "installment").length,
    paypal: payments.filter((p) => p.method === "paypal").length,
    crypto: payments.filter((p) => p.method === "crypto").length,
  };
}

export function filterPaymentsList(
  payments: AdminPaymentRow[],
  options: {
    search: string;
    statusFilter: PaymentStatusFilter;
    methodFilter: PaymentMethodFilter;
    quickFilter: PaymentQuickFilter;
    sort: PaymentSortKey;
    sortDesc: boolean;
  },
): AdminPaymentRow[] {
  const q = options.search.trim().toLowerCase();
  const now = Date.now();
  let rows = payments.filter((p) => {
    if (options.statusFilter !== "all" && p.status !== options.statusFilter) return false;
    if (options.methodFilter !== "all" && p.method !== options.methodFilter) return false;
    if (options.quickFilter === "paid" && p.status !== "paye") return false;
    if (options.quickFilter === "pending" && p.status !== "en_attente") return false;
    if (options.quickFilter === "failed" && p.status !== "echoue") return false;
    if (options.quickFilter === "week" && now - new Date(p.createdAt).getTime() > WEEK_MS) {
      return false;
    }
    if (options.quickFilter === "high_amount" && p.amount < HIGH_AMOUNT_FCFA) return false;
    if (!q) return true;
    return (
      p.customerName.toLowerCase().includes(q) ||
      p.vehicleLabel.toLowerCase().includes(q) ||
      p.method.toLowerCase().includes(q) ||
      paymentMethodLabel(p.method).toLowerCase().includes(q) ||
      paymentStatusLabel(p.status).toLowerCase().includes(q)
    );
  });

  const dir = options.sortDesc ? -1 : 1;
  rows = [...rows].sort((a, b) => {
    if (options.sort === "amount") return (a.amount - b.amount) * dir;
    if (options.sort === "method") return paymentMethodLabel(a.method).localeCompare(paymentMethodLabel(b.method), "fr") * dir;
    if (options.sort === "customer") return a.customerName.localeCompare(b.customerName, "fr") * dir;
    const at = new Date(a.paidAt ?? a.createdAt).getTime();
    const bt = new Date(b.paidAt ?? b.createdAt).getTime();
    return (at - bt) * dir;
  });

  return rows;
}

export function getPendingPayments(payments: AdminPaymentRow[]): AdminPaymentRow[] {
  return payments
    .filter((p) => p.status === "en_attente")
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);
}

export function getFailedPayments(payments: AdminPaymentRow[]): AdminPaymentRow[] {
  return payments
    .filter((p) => p.status === "echoue")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);
}

export function getLargestPayments(payments: AdminPaymentRow[]): AdminPaymentRow[] {
  return [...payments].sort((a, b) => b.amount - a.amount).slice(0, 8);
}

export function getPendingInvoices(finance: AdminFinanceData | null) {
  if (!finance) return [];
  return finance.recentInvoices
    .filter((i) => i.status === "En attente")
    .slice(0, 8);
}

export function buildFinanceStatusBreakdown(payments: AdminPaymentRow[]): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  const items = [
    { key: "paye", label: "Payés", color: "#16a34a" },
    { key: "en_attente", label: "En attente", color: "#d97706" },
    { key: "echoue", label: "Échoués", color: "#dc2626" },
    { key: "rembourse", label: "Remboursés", color: "#6b7280" },
  ] as const;
  return {
    labels: items.map((i) => i.label),
    data: items.map((i) => payments.filter((p) => p.status === i.key).length),
    colors: items.map((i) => i.color),
  };
}

export function buildFinanceTreasuryBars(finance: AdminFinanceData | null): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  if (!finance) {
    return { labels: ["Encaissements", "Décaissements"], data: [0, 0], colors: ["#16a34a", "#dc2626"] };
  }
  return {
    labels: ["Encaissements", "Décaissements", "À encaisser", "À payer"],
    data: [
      finance.treasury.cashIn,
      finance.treasury.cashOut,
      finance.treasury.pendingIn,
      finance.treasury.pendingOut,
    ],
    colors: ["#16a34a", "#dc2626", "#d97706", "#7c3aed"],
  };
}

export function exportPaymentsCsv(rows: AdminPaymentRow[]) {
  const header = "Client;Véhicule;Montant (FCFA);Méthode;Statut;Date paiement;Créé le";
  const body = rows.map((p) =>
    [
      p.customerName,
      p.vehicleLabel,
      String(p.amount),
      paymentMethodLabel(p.method),
      paymentStatusLabel(p.status),
      p.paidAt ? formatDate(p.paidAt) : "",
      formatDate(p.createdAt),
    ].join(";"),
  );
  const blob = new Blob([`\uFEFF${[header, ...body].join("\n")}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `goride-paiements-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function sumFilteredAmount(rows: AdminPaymentRow[]): number {
  return rows.reduce((s, p) => s + p.amount, 0);
}
