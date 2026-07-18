/** Emplacements ordonnés comme sur la page d'accueil (haut → bas). */
export const HOME_BANNER_PLACEMENTS = [
  "after_category_electrique",
  "after_favorites",
  "after_categories",
  "after_brands",
  "after_best_price",
  "after_trust",
  "after_services",
  "before_search",
  "after_fleet",
  "before_reviews",
] as const;

export type HomeBannerPlacement = (typeof HOME_BANNER_PLACEMENTS)[number];

export const HOME_BANNER_PLACEMENT_LABELS: Record<HomeBannerPlacement, string> = {
  after_category_electrique: "Après la catégorie Électrique",
  after_favorites: "Après les véhicules favoris",
  after_categories: "Après les catégories",
  after_brands: "Après les marques",
  after_best_price: "Après les meilleurs prix",
  after_trust: "Après la barre de confiance",
  after_services: "Après les cartes services",
  before_search: "Avant le bloc recherche",
  after_fleet: "Après le catalogue flotte",
  before_reviews: "Avant les avis clients",
};

export const HOME_BANNER_PLACEMENT_HINTS: Partial<Record<HomeBannerPlacement, string>> = {
  after_category_electrique: "Sous le bandeau véhicules Électrique — idéal pour une offre d'entrée ou découverte.",
  after_favorites: "Pause entre deux bandeaux véhicules — relance l'exploration.",
  after_categories: "Après la découverte par type — cross-sell (chauffeur, entreprise…).",
  after_brands: "Après les marques — cible fidélité ou partenariat.",
  after_best_price: "Fin du bloc véhicules curatés — dernier coup avant le contenu éditorial.",
  after_trust: "Juste après les garanties — renforce la confiance avec une preuve ou promo.",
  after_services: "Entre services et offres flash — oriente vers un service précis.",
  before_search: "Avant la recherche — moment conversion (code promo, urgence).",
  after_fleet: "Après avoir parcouru la flotte — rappel réservation ou app mobile.",
  before_reviews: "Avant les témoignages — social proof complémentaire ou programme fidélité.",
};

export type PublicHomeBanner = {
  placement: HomeBannerPlacement;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  linkHref: string | null;
  linkLabel: string | null;
};

export function isHomeBannerPlacement(value: string): value is HomeBannerPlacement {
  return (HOME_BANNER_PLACEMENTS as readonly string[]).includes(value);
}
