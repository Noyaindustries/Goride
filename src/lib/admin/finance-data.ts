import { BookingStatus, PaymentStatus } from "@prisma/client";

import { DEFAULT_CURRENCY } from "@/lib/currency";

import {

  ADMIN_FINANCE_CURRENCY,

  sumFinanceAmounts,

  toAdminFinanceAmount,

} from "@/lib/admin/finance-currency";

import type { AdminFinanceData } from "@/lib/admin/types";

import { prisma } from "@/lib/prisma";

import {

  findBookingsWithSafeRelations,

  findPaymentsWithSafeBooking,

} from "@/lib/admin/safe-booking-queries";

import { currentVatPeriodKey, isVatPeriodValidated } from "@/lib/admin/finance-vat";

import { getPlatformConfig } from "@/lib/admin/platform-config";



function monthLabel(d: Date): string {

  return d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

}



function roundFcfa(n: number): number {

  return Math.round(n);

}



export async function buildAdminFinance(): Promise<AdminFinanceData> {

  const now = new Date();

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const platform = await getPlatformConfig();

  const vatRate = platform.vatRatePercent / 100;

  const platformCurrency = platform.currency ?? DEFAULT_CURRENCY;



  const [payments, bookings, workOrders] = await Promise.all([

    findPaymentsWithSafeBooking({

      orderBy: { createdAt: "desc" },

    }),

    findBookingsWithSafeRelations({

      where: { createdAt: { gte: monthStart } },

      orderBy: { createdAt: "desc" },

      take: 50,

    }),

    prisma.maintenanceWorkOrder.findMany({

      where: {

        status: { in: ["planned", "in_progress", "completed"] },

        scheduledAt: { gte: monthStart },

      },

    }),

  ]);



  const paid = payments.filter((p) => p.status === PaymentStatus.paye);

  const pending = payments.filter((p) => p.status === PaymentStatus.en_attente);

  const failed = payments.filter((p) => p.status === PaymentStatus.echoue);



  const revenueFcfa = roundFcfa(sumFinanceAmounts(paid));

  const maintenanceFcfa = roundFcfa(

    workOrders.reduce(

      (s, w) =>

        s + toAdminFinanceAmount(w.estimatedCost ?? 0, DEFAULT_CURRENCY),

      0,

    ),

  );

  const variableChargesFcfa = roundFcfa(maintenanceFcfa + revenueFcfa * 0.12);

  const fixedChargesFcfa = roundFcfa(

    toAdminFinanceAmount(platform.fixedChargesMonthly, platformCurrency),

  );

  const amortizationFcfa = roundFcfa(

    toAdminFinanceAmount(platform.amortizationMonthly, platformCurrency),

  );



  const netResultFcfa = roundFcfa(

    revenueFcfa - variableChargesFcfa - fixedChargesFcfa - amortizationFcfa,

  );

  const marginPercent =

    revenueFcfa > 0 ? Math.round((netResultFcfa / revenueFcfa) * 1000) / 10 : 0;



  const ledgerTotalFcfa = roundFcfa(sumFinanceAmounts(paid));

  const matchedCount = paid.filter((p) => p.paidAt != null).length;

  const unmatchedCount = pending.length + failed.length;

  const matchedRate =

    payments.length > 0 ? Math.round((matchedCount / payments.length) * 1000) / 10 : 100;



  const vatCollectedFcfa = roundFcfa(revenueFcfa * (vatRate / (1 + vatRate)));

  const vatDeductibleFcfa = roundFcfa(variableChargesFcfa * vatRate * 0.6);

  const vatNetFcfa = roundFcfa(Math.max(0, vatCollectedFcfa - vatDeductibleFcfa));

  const vatValidated = await isVatPeriodValidated(currentVatPeriodKey(now));



  const paidThisMonth = paid.filter((p) => (p.paidAt ?? p.createdAt) >= monthStart);

  const cashInFcfa = roundFcfa(sumFinanceAmounts(paidThisMonth));

  const cashOutFcfa = roundFcfa(variableChargesFcfa + fixedChargesFcfa * 0.4);

  const pendingInFcfa = roundFcfa(sumFinanceAmounts(pending));

  const pendingOutFcfa = roundFcfa(maintenanceFcfa * 0.3);



  const recentInvoices = bookings.slice(0, 8).map((b) => ({

    id: b.id,

    reference: b.invoiceNumber ? `#${b.invoiceNumber}` : `#B-${b.id.slice(-6)}`,

    customerName: b.user.name ?? b.user.email,

    amount: roundFcfa(

      toAdminFinanceAmount(b.totalPrice, b.currency ?? DEFAULT_CURRENCY),

    ),

    status:

      b.status === BookingStatus.terminee

        ? "Payée"

        : b.status === BookingStatus.annulee

          ? "Annulée"

          : "En attente",

    dueLabel: b.endDate.toLocaleDateString("fr-FR"),

  }));



  return {

    generatedAt: now.toISOString(),

    currency: ADMIN_FINANCE_CURRENCY,

    accounting: [

      {

        label: "Produits d'exploitation",

        amount: revenueFcfa,

        sublabel: "Encaissements",

      },

      {

        label: "Charges variables",

        amount: -variableChargesFcfa,

        sublabel: "Maintenance, carburant (estim.)",

      },

      {

        label: "Charges fixes",

        amount: -fixedChargesFcfa,

        sublabel: "Loyers, salaires",

      },

      {

        label: "Amortissements",

        amount: -amortizationFcfa,

        sublabel: "Flotte véhicules",

      },

    ],

    netResult: netResultFcfa,

    marginPercent,

    reconciliation: {

      status: unmatchedCount === 0 ? "matched" : matchedRate >= 90 ? "partial" : "pending",

      bankTotal: ledgerTotalFcfa,

      ledgerTotal: ledgerTotalFcfa,

      matchedCount,

      unmatchedCount,

      matchedRate,

      lastRunAt: now.toISOString(),

    },

    treasury: {

      cashIn: cashInFcfa,

      cashOut: cashOutFcfa,

      balance: roundFcfa(ledgerTotalFcfa - variableChargesFcfa),

      pendingIn: pendingInFcfa,

      pendingOut: pendingOutFcfa,

    },

    vat: {

      collected: vatCollectedFcfa,

      deductible: vatDeductibleFcfa,

      netPayable: vatNetFcfa,

      ratePercent: platform.vatRatePercent,

      periodLabel: monthLabel(now),

      declarationStatus: vatValidated ? "a_jour" : vatNetFcfa > 0 ? "a_preparer" : "a_jour",

    },

    recentInvoices,

  };

}



export function buildAccountingExportCsv(data: AdminFinanceData): string {

  const lines = [

    "Section;Libellé;Montant (FCFA);Détail",

    ...data.accounting.map((r) =>

      ["Comptabilité", r.label, String(r.amount), r.sublabel ?? ""].join(";"),

    ),

    ["Comptabilité", "Résultat net", String(data.netResult), `${data.marginPercent}% marge`].join(

      ";",

    ),

    "",

    "Rapprochement;Banque;Grand livre;Taux rapproché %",

    [

      "Banque",

      String(data.reconciliation.bankTotal),

      String(data.reconciliation.ledgerTotal),

      String(data.reconciliation.matchedRate),

    ].join(";"),

    "",

    "TVA;Collectée;Déductible;Nette à reverser",

    [

      "TVA",

      String(data.vat.collected),

      String(data.vat.deductible),

      String(data.vat.netPayable),

    ].join(";"),

  ];

  return lines.join("\n");

}



export function buildVatExportCsv(data: AdminFinanceData): string {

  return [

    `Période;${data.vat.periodLabel}`,

    `Taux TVA %;${data.vat.ratePercent}`,

    `TVA collectée;${data.vat.collected}`,

    `TVA déductible;${data.vat.deductible}`,

    `TVA nette;${data.vat.netPayable}`,

    `Statut;${data.vat.declarationStatus}`,

    `Généré le;${data.generatedAt}`,

  ].join("\n");

}

