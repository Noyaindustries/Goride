import type { HomeBannerPlacement } from "@/lib/public/home-banners";

export type DefaultHomeBannerSeed = {
  placement: HomeBannerPlacement;
  title: string;
  subtitle: string;
  linkHref: string;
  linkLabel: string;
  imageUrl?: string;
};

export const DEFAULT_HOME_BANNER_SEEDS: DefaultHomeBannerSeed[] = [
  {
    placement: "after_category_electrique",
    title: "Première location ?",
    subtitle: "Parcourez la flotte mise en avant et réservez en quelques clics — sans engagement.",
    linkHref: "/vehicules",
    linkLabel: "Explorer la flotte",
    imageUrl:
      "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1200&q=80",
  },
  {
    placement: "after_favorites",
    title: "Offre week-end",
    subtitle: "Réservez 3 jours ou plus et profitez de tarifs préférentiels sur une sélection SUV.",
    linkHref: "/vehicules",
    linkLabel: "Voir les offres",
    imageUrl:
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1200&q=80",
  },
  {
    placement: "after_categories",
    title: "Location avec chauffeur",
    subtitle: "Déplacements professionnels ou événements : chauffeur certifié GoRide à la demande.",
    linkHref: "/nos-services",
    linkLabel: "Découvrir le service",
    imageUrl:
      "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=1200&q=80",
  },
  {
    placement: "after_brands",
    title: "Entreprises & flottes",
    subtitle: "Contrats sur mesure, facturation centralisée et support dédié 24h/24.",
    linkHref: "/nos-services",
    linkLabel: "Demander un devis",
    imageUrl:
      "https://images.unsplash.com/photo-148529157115f-772de1444bb7?auto=format&fit=crop&w=1200&q=80",
  },
  {
    placement: "after_best_price",
    title: "Paiement sécurisé",
    subtitle: "Mobile Money, carte bancaire : confirmation instantanée et reçu par email.",
    linkHref: "/vehicules",
    linkLabel: "Réserver maintenant",
    imageUrl:
      "https://images.unsplash.com/photo-1568605117035-7fe8376d5b90?auto=format&fit=crop&w=1200&q=80",
  },
  {
    placement: "after_trust",
    title: "Véhicules contrôlés & assurés",
    subtitle: "Chaque location inclut une assistance dédiée et un suivi transparent de votre réservation.",
    linkHref: "/nos-services",
    linkLabel: "Nos garanties",
    imageUrl:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80",
  },
  {
    placement: "after_services",
    title: "Besoin d'un chauffeur ?",
    subtitle: "Mariages, déplacements pro ou transferts aéroport — service sur mesure partout en Côte d'Ivoire.",
    linkHref: "/nos-services",
    linkLabel: "Voir les formules",
    imageUrl:
      "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1200&q=80",
  },
  {
    placement: "before_search",
    title: "−10 % sur votre première réservation",
    subtitle: "Indiquez vos dates et votre ville : les véhicules disponibles s'affichent en temps réel.",
    linkHref: "#search-section",
    linkLabel: "Lancer une recherche",
    imageUrl:
      "https://images.unsplash.com/photo-1583121274602-3e2820f50d2d?auto=format&fit=crop&w=1200&q=80",
  },
  {
    placement: "after_fleet",
    title: "Téléchargez l'app GoRide",
    subtitle: "Suivez vos réservations, recevez vos reçus et réservez encore plus vite depuis votre mobile.",
    linkHref: "/vehicules",
    linkLabel: "Réserver en ligne",
    imageUrl:
      "https://images.unsplash.com/photo-1517940310602-723de1b9c1e5?auto=format&fit=crop&w=1200&q=80",
  },
  {
    placement: "before_reviews",
    title: "Rejoignez des milliers de conducteurs",
    subtitle: "Note moyenne élevée sur Abidjan et les grandes villes — la qualité avant tout.",
    linkHref: "/vehicules",
    linkLabel: "Voir les avis",
    imageUrl:
      "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=1200&q=80",
  },
];
