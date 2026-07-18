import { formatPrice } from "@/lib/format";

type ContractInput = {
  renterName: string;
  renterEmail: string;
  vehicleLabel: string;
  licensePlate: string;
  agencyName: string;
  agencyCity: string;
  startDate: Date;
  endDate: Date;
  totalPrice: number;
  currency: string;
  version: string;
};

export function buildRentalContractHtml(input: ContractInput): string {
  const start = input.startDate.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
  const end = input.endDate.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
  const amount = formatPrice(
    input.totalPrice,
    input.currency === "EUR" ? "EUR" : "XOF",
  );

  return `
<article class="contract">
  <h1>Contrat de location GoRide</h1>
  <p class="muted">Version ${input.version} — signature électronique</p>
  <section>
    <h2>1. Parties</h2>
    <p><strong>Locataire :</strong> ${escapeHtml(input.renterName)} (${escapeHtml(input.renterEmail)})</p>
    <p><strong>Loueur :</strong> ${escapeHtml(input.agencyName)} — ${escapeHtml(input.agencyCity)}</p>
  </section>
  <section>
    <h2>2. Véhicule</h2>
    <p>${escapeHtml(input.vehicleLabel)} — immat. ${escapeHtml(input.licensePlate)}</p>
  </section>
  <section>
    <h2>3. Période & tarif</h2>
    <p>Départ : ${escapeHtml(start)}<br/>Retour : ${escapeHtml(end)}</p>
    <p>Montant convenu : <strong>${escapeHtml(amount)}</strong></p>
  </section>
  <section>
    <h2>4. Conditions principales</h2>
    <ul>
      <li>Le locataire dispose d'une licence valide et accepte l'état du véhicule constaté lors de l'inspection digitale.</li>
      <li>Utilisation conforme au code de la route ; interdiction de sous-location sans accord.</li>
      <li>Restitution avec le niveau de carburant / charge indiqué à la prise en main.</li>
      <li>Dommages non déclarés à l'inspection pourront être facturés selon la grille GoRide.</li>
      <li>Clé virtuelle (QR / Bluetooth) personnelle et non transférable pour la durée de la location.</li>
    </ul>
  </section>
  <section>
    <h2>5. Acceptation</h2>
    <p>En signant électroniquement, le locataire reconnaît avoir lu et accepté l'ensemble des clauses ci-dessus.</p>
  </section>
</article>`.trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
