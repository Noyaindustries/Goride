"use client";

const PROMO_ITEMS = [
  {
    icon: "fa-bolt",
    title: "Réservation rapide",
    desc: "Disponibilité en temps réel et confirmation immédiate.",
  },
  {
    icon: "fa-tags",
    title: "Tarif à l'heure",
    desc: "Prix transparents, acompte 30 % à la réservation.",
  },
  {
    icon: "fa-map-marked-alt",
    title: "Abidjan & environs",
    desc: "Prise en charge en agence ou zone sélectionnée.",
  },
  {
    icon: "fa-star",
    title: "Flotte entretenue",
    desc: "Véhicules récents, contrôlés avant chaque location.",
  },
] as const;

type HomePromoStripProps = {
  onExploreFleet: () => void;
};

export function HomePromoStrip({ onExploreFleet }: HomePromoStripProps) {
  return (
    <section className="home-promo-strip" aria-label="Avantages GoRide">
      <div className="home-promo-inner">
        {PROMO_ITEMS.map((item) => (
          <article key={item.title} className="home-promo-card">
            <span className="home-promo-icon" aria-hidden>
              <i className={`fas ${item.icon}`} />
            </span>
            <h3>{item.title}</h3>
            <p>{item.desc}</p>
          </article>
        ))}
        <button type="button" className="home-promo-cta" onClick={onExploreFleet}>
          <span>Voir les véhicules disponibles</span>
          <i className="fas fa-arrow-right" aria-hidden />
        </button>
      </div>
    </section>
  );
}
