"use client";

const TRUST_ITEMS = [
  { icon: "fa-shield-alt", label: "Véhicules assurés" },
  { icon: "fa-lock", label: "Paiement sécurisé Stripe" },
  { icon: "fa-headset", label: "Assistance 24h/24" },
  { icon: "fa-map-marker-alt", label: "Agences vérifiées" },
  { icon: "fa-file-contract", label: "Contrat numérique" },
];

export function TrustBar() {
  return (
    <section className="trust-bar" aria-label="Garanties GoRide">
      <div className="trust-bar-inner">
        {TRUST_ITEMS.map((item) => (
          <div key={item.label} className="trust-item">
            <span className="trust-icon" aria-hidden>
              <i className={`fas ${item.icon}`} />
            </span>
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
