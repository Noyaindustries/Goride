import { formatDateTime, formatPrice } from "@/lib/format";
import type { CheckoutFeesResult } from "@/lib/checkout/fees";

export function generateInvoiceNumber(bookingId: string): string {
  const year = new Date().getFullYear();
  const suffix = bookingId.slice(-6).toUpperCase();
  return `GR-${year}-${suffix}`;
}

export function buildCheckoutInvoiceHtml(params: {
  invoiceNumber: string;
  issuedAt: Date;
  renterName: string;
  renterEmail: string;
  vehicleLabel: string;
  licensePlate: string;
  agencyName: string;
  agencyCity: string;
  rentalTotal: number;
  extraFees: CheckoutFeesResult;
  balanceDue: number;
  currency: string;
  paid: boolean;
}): string {
  const feeRows = params.extraFees.lines
    .map(
      (l) =>
        `<tr><td>${escapeHtml(l.label)}</td><td style="text-align:right">${formatPrice(l.amount, params.currency)}</td></tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"/><title>Facture ${escapeHtml(params.invoiceNumber)}</title>
<style>
  body{font-family:system-ui,sans-serif;color:#18181b;max-width:720px;margin:0 auto;padding:24px}
  h1{color:#059669;font-size:1.5rem}
  table{width:100%;border-collapse:collapse;margin:16px 0}
  th,td{padding:8px;border-bottom:1px solid #e4e4e7;text-align:left}
  .total{font-weight:700;font-size:1.1rem}
  .badge{display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600}
  .paid{background:#d1fae5;color:#065f46}
  .due{background:#fef3c7;color:#92400e}
</style></head>
<body>
  <h1>GoRide — Facture de fin de location</h1>
  <p><strong>N° ${escapeHtml(params.invoiceNumber)}</strong><br/>
  Émise le ${formatDateTime(params.issuedAt.toISOString())}</p>
  <p>
    <strong>${escapeHtml(params.renterName)}</strong><br/>
    ${escapeHtml(params.renterEmail)}
  </p>
  <p>
    Véhicule : <strong>${escapeHtml(params.vehicleLabel)}</strong> (${escapeHtml(params.licensePlate)})<br/>
    Agence : ${escapeHtml(params.agencyName)} — ${escapeHtml(params.agencyCity)}
  </p>
  <h2>Détail</h2>
  <table>
    <thead><tr><th>Libellé</th><th style="text-align:right">Montant</th></tr></thead>
    <tbody>
      <tr><td>Location (contrat initial)</td><td style="text-align:right">${formatPrice(params.rentalTotal, params.currency)}</td></tr>
      ${feeRows || '<tr><td colspan="2">Aucun frais supplémentaire</td></tr>'}
    </tbody>
    <tfoot>
      <tr class="total"><td>Frais supplémentaires</td><td style="text-align:right">${formatPrice(params.extraFees.subtotal, params.currency)}</td></tr>
      <tr class="total"><td>Solde à régler</td><td style="text-align:right">${formatPrice(params.balanceDue, params.currency)}</td></tr>
    </tfoot>
  </table>
  <p>
    <span class="badge ${params.paid ? "paid" : "due"}">${params.paid ? "Soldée" : "En attente de paiement"}</span>
  </p>
  <p style="font-size:12px;color:#71717a">Document généré automatiquement à l'issue du check-out digital GoRide.</p>
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
