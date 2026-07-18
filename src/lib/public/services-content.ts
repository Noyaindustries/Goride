import type { RentalType } from "@/lib/booking-options";

export type ServiceSlug =
  | "location-horaire"
  | "chauffeur-premium"
  | "reservation-telephone"
  | "solutions-entreprises"
  | "flotte-premium"
  | "services-sur-mesure"
  | "location-courte-duree"
  | "location-longue-duree"
  | "assurance-protection"
  | "support-client"
  | "paiement-securise"
  | "reseau-agences";

export type ServiceSubFeature = {
  icon: string;
  title: string;
  desc: string;
};

export type ServiceBlock = {
  icon: string;
  title: string;
  desc: string;
  highlights: string[];
};

export type ServiceOffering = {
  slug: ServiceSlug;
  icon: string;
  title: string;
  tagline: string;
  desc: string;
  highlights: string[];
  subFeatures: ServiceSubFeature[];
  audience?: string;
  cta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  relatedSlugs?: ServiceSlug[];
};

export const FEATURED_SERVICE_SLUGS: ServiceSlug[] = [
  "location-horaire",
  "chauffeur-premium",
  "reservation-telephone",
  "solutions-entreprises",
];

export const NAV_SERVICE_SLUGS: ServiceSlug[] = [
  ...FEATURED_SERVICE_SLUGS,
];

export type ServiceBookingParams = {
  rentalType?: RentalType;
  category?: string;
  city?: string;
  start?: string;
  end?: string;
};

/** Paramètres catalogue / réservation suggérés par offre */
export const SERVICE_BOOKING_BY_SLUG: Partial<Record<ServiceSlug, ServiceBookingParams>> = {
  "location-horaire": { rentalType: "horaire" },
  "chauffeur-premium": { rentalType: "journaliere", category: "premium" },
  "solutions-entreprises": { rentalType: "journaliere", category: "premium" },
  "flotte-premium": { category: "premium" },
  "services-sur-mesure": { rentalType: "journaliere" },
  "location-courte-duree": { rentalType: "journaliere" },
  "location-longue-duree": { rentalType: "journaliere" },
  "assurance-protection": { rentalType: "journaliere" },
  "paiement-securise": { rentalType: "journaliere" },
};

export type NavMenuEntry =
  | { type: "link"; href: string; label: string }
  | { type: "divider" };

export const SERVICE_OFFERINGS: ServiceOffering[] = [
  {
    slug: "location-horaire",
    icon: "fa-clock",
    title: "Location horaire",
    tagline: "Payez à l'heure, roulez à votre rythme",
    desc: "Idéal pour un rendez-vous d'affaires, un déplacement en ville ou une course ponctuelle. Tarification horaire transparente en FCFA, sans surprise à la confirmation.",
    audience: "Particuliers, professionnels, événements",
    highlights: [
      "Tarif affiché en FCFA / heure avant validation",
      "Minimum de 3 heures de location",
      "Prolongation possible via le support",
      "Véhicules disponibles en temps réel",
    ],
    subFeatures: [
      {
        icon: "fa-gauge-high",
        title: "Devis horaire instantané",
        desc: "Le récapitulatif de réservation calcule automatiquement la durée et le montant à l'heure.",
      },
      {
        icon: "fa-calendar-plus",
        title: "Créneaux flexibles",
        desc: "Choisissez vos heures de départ et de retour selon votre agenda du jour.",
      },
      {
        icon: "fa-car",
        title: "Large choix de catégories",
        desc: "Économique, berline, SUV ou premium — filtrez le catalogue par ville et disponibilité.",
      },
      {
        icon: "fa-shield-halved",
        title: "Assurance incluse",
        desc: "Couverture de base incluse ; options renforcées sélectionnables à l'étape options.",
      },
      {
        icon: "fa-clock-rotate-left",
        title: "Prolongation simple",
        desc: "Besoin de plus de temps ? Contactez le support 24/7 pour étendre votre location.",
      },
      {
        icon: "fa-map-marker-alt",
        title: "Retrait en agence",
        desc: "Prise en charge dans le réseau GoRide à Abidjan et dans les principales villes.",
      },
    ],
    cta: { label: "Réserver à l'heure", href: "/vehicules" },
    secondaryCta: { label: "Voir les tarifs", href: "/nos-services/assurance-protection" },
    relatedSlugs: ["flotte-premium", "assurance-protection", "support-client"],
  },
  {
    slug: "chauffeur-premium",
    icon: "fa-user-tie",
    title: "Chauffeur premium",
    tagline: "Voyagez sans conduire, en toute sérénité",
    desc: "Chauffeurs expérimentés, discrets et ponctuels pour vos transferts aéroport, rendez-vous d'affaires, cérémonies et mises à disposition.",
    audience: "Dirigeants, diplomates, touristes, événementiel",
    highlights: [
      "Accueil personnalisé et assistance bagages",
      "Transferts aéroport et inter-villes",
      "Mise à disposition à la journée",
      "Disponibilité selon agence et créneau",
    ],
    subFeatures: [
      {
        icon: "fa-plane-arrival",
        title: "Transfert aéroport",
        desc: "Accueil à l'aéroport FHB ou autre terminal avec suivi de vol sur demande.",
      },
      {
        icon: "fa-briefcase",
        title: "Business & VIP",
        desc: "Déplacements Plateau, Cocody, zones d'affaires — véhicule haut de gamme.",
      },
      {
        icon: "fa-champagne-glasses",
        title: "Événements & mariages",
        desc: "Mise à disposition pour cérémonies, galas et réceptions privées.",
      },
      {
        icon: "fa-route",
        title: "Trajets inter-villes",
        desc: "Bouaké, Yamoussoukro, San-Pédro : itinéraires sur devis avec pause conducteur.",
      },
      {
        icon: "fa-user-shield",
        title: "Chauffeurs vérifiés",
        desc: "Profils formés, tenue professionnelle et connaissance du réseau routier ivoirien.",
      },
      {
        icon: "fa-comments",
        title: "Briefing itinéraire",
        desc: "Précisez vos arrêts et contraintes horaires lors de la réservation ou par téléphone.",
      },
    ],
    cta: { label: "Demander un chauffeur", href: "/support" },
    secondaryCta: { label: "Voir la flotte premium", href: "/vehicules?category=premium" },
    relatedSlugs: ["services-sur-mesure", "flotte-premium", "reservation-telephone"],
  },
  {
    slug: "reservation-telephone",
    icon: "fa-phone-volume",
    title: "Réservation par téléphone",
    tagline: "Un conseiller prend votre course, 24h/24",
    desc: "Pas d'application ou peu à l'aise avec le digital ? Notre centre d'appels enregistre votre demande, confirme le véhicule et coordonne la prise en charge.",
    audience: "Seniors, entreprises, clients sans smartphone",
    highlights: [
      "Ligne dédiée 24h/24, 7j/7",
      "Confirmation par SMS ou e-mail",
      "Paiement guidé par le conseiller",
      "Même flotte que la réservation en ligne",
    ],
    subFeatures: [
      {
        icon: "fa-headset",
        title: "Conseiller humain",
        desc: "Un interlocuteur francophone vous guide de A à Z, sans chatbot obligatoire.",
      },
      {
        icon: "fa-list-check",
        title: "Prise de commande complète",
        desc: "Dates, lieu, catégorie, options assurance et services additionnels.",
      },
      {
        icon: "fa-sms",
        title: "Confirmation écrite",
        desc: "Récapitulatif envoyé par SMS ou e-mail avec numéro de dossier.",
      },
      {
        icon: "fa-credit-card",
        title: "Paiement assisté",
        desc: "Lien de paiement sécurisé ou instructions Mobile Money selon votre préférence.",
      },
      {
        icon: "fa-car-side",
        title: "Dispatch véhicule proche",
        desc: "Attribution du véhicule disponible le plus proche de votre point de départ.",
      },
      {
        icon: "fa-language",
        title: "FR · EN · ES",
        desc: "Assistance possible en français, anglais et espagnol selon les créneaux.",
      },
    ],
    cta: { label: "Appeler le centre", href: "/support" },
    secondaryCta: { label: "Réserver en ligne", href: "/vehicules" },
    relatedSlugs: ["support-client", "location-horaire", "chauffeur-premium"],
  },
  {
    slug: "solutions-entreprises",
    icon: "fa-building",
    title: "Solutions entreprises",
    tagline: "Mobilité B2B clé en main",
    desc: "Externalisez la mobilité de vos équipes : flotte dédiée, facturation consolidée, interlocuteur unique et reporting pour vos directions financière et RH.",
    audience: "PME, grands comptes, ONG, missions internationales",
    highlights: [
      "Comptes multi-utilisateurs",
      "Facturation mensuelle consolidée",
      "Priorité flotte premium",
      "Interlocuteur dédié B2B",
    ],
    subFeatures: [
      {
        icon: "fa-users-gear",
        title: "Comptes collaborateurs",
        desc: "Plusieurs conducteurs autorisés sous un même contrat entreprise.",
      },
      {
        icon: "fa-file-invoice",
        title: "Facturation groupée",
        desc: "Une facture mensuelle avec ventilation par service ou par centre de coût.",
      },
      {
        icon: "fa-chart-line",
        title: "Reporting mobilité",
        desc: "Suivi des dépenses, kilomètres et véhicules les plus utilisés.",
      },
      {
        icon: "fa-handshake",
        title: "Interlocuteur dédié",
        desc: "Un chargé de compte pour vos demandes urgentes et vos appels d'offres.",
      },
      {
        icon: "fa-car-on",
        title: "Flotte externalisée",
        desc: "Location longue durée ou pool de véhicules selon la taille de votre structure.",
      },
      {
        icon: "fa-percent",
        title: "Conditions préférentielles",
        desc: "Tarifs dégressifs et priorité de disponibilité pour les volumes récurrents.",
      },
    ],
    cta: { label: "Contacter l'équipe B2B", href: "/support" },
    secondaryCta: { label: "Découvrir la flotte", href: "/vehicules" },
    relatedSlugs: ["location-longue-duree", "flotte-premium", "paiement-securise"],
  },
  {
    slug: "flotte-premium",
    icon: "fa-car-side",
    title: "Location haut de gamme",
    tagline: "Berlines, SUV et 4×4 récents",
    desc: "Une flotte entretenue et contrôlée avant chaque location — du véhicule économique au modèle premium pour tous vos déplacements en Côte d'Ivoire.",
    highlights: [
      "Flotte récente, entretenue et équipée",
      "Location courte, moyenne ou longue durée",
      "Assurance tous risques incluse",
      "Tarifs affichés en FCFA avant validation",
    ],
    subFeatures: [
      {
        icon: "fa-clipboard-check",
        title: "Contrôle avant départ",
        desc: "Inspection, niveau carburant et photos à l'état des lieux digital.",
      },
      {
        icon: "fa-gem",
        title: "Catégories premium",
        desc: "Berlines, SUV, 4×4 et électrique selon les agences.",
      },
      {
        icon: "fa-calendar-day",
        title: "Courte & longue durée",
        desc: "De quelques heures à plusieurs mois avec formules adaptées.",
      },
      {
        icon: "fa-wrench",
        title: "Maintenance suivie",
        desc: "Révisions planifiées et véhicules retirés du catalogue si non conformes.",
      },
    ],
    cta: { label: "Parcourir le catalogue", href: "/vehicules" },
    relatedSlugs: ["location-courte-duree", "location-longue-duree", "assurance-protection"],
  },
  {
    slug: "services-sur-mesure",
    icon: "fa-gem",
    title: "Services sur mesure",
    tagline: "Conciergerie mobilité & options premium",
    desc: "Sièges enfants, GPS, Wi-Fi, livraison à domicile et accompagnement concierge pendant toute la location.",
    highlights: [
      "Sièges enfants, GPS, Wi-Fi à la demande",
      "Assistance 24/7 et conciergerie mobilité",
      "Options premium lors de la réservation",
    ],
    subFeatures: [
      {
        icon: "fa-bell-concierge",
        title: "Conciergerie premium",
        desc: "Réservations, itinéraires et assistance 7j/7 pendant la location.",
      },
      {
        icon: "fa-truck",
        title: "Livraison à domicile",
        desc: "Prise en charge et restitution du véhicule à l'adresse convenue.",
      },
      {
        icon: "fa-child",
        title: "Siège enfant",
        desc: "Équipement bébé/enfant sur demande selon disponibilité agence.",
      },
      {
        icon: "fa-gas-pump",
        title: "Carburant pré-payé",
        desc: "Option plein pré-payé pour simplifier la restitution.",
      },
    ],
    cta: { label: "Personnaliser une réservation", href: "/vehicules" },
    relatedSlugs: ["chauffeur-premium", "flotte-premium"],
  },
  {
    slug: "location-courte-duree",
    icon: "fa-calendar-day",
    title: "Location courte durée",
    tagline: "Quelques heures à quelques jours",
    desc: "Pour vos week-ends, missions courtes ou remplacements temporaires — disponibilité en temps réel et retrait en agence.",
    highlights: ["Disponibilité en temps réel", "Retrait en agence", "Kilométrage flexible"],
    subFeatures: [
      {
        icon: "fa-bolt",
        title: "Réservation express",
        desc: "Confirmation en moins de 3 minutes en ligne.",
      },
      {
        icon: "fa-road",
        title: "Kilométrage adapté",
        desc: "Forfaits journaliers ou horaires selon le type de location.",
      },
      {
        icon: "fa-mobile-screen",
        title: "Suivi digital",
        desc: "Contrat, check-in et check-out depuis votre espace client.",
      },
    ],
    cta: { label: "Réserver maintenant", href: "/vehicules" },
    relatedSlugs: ["location-horaire", "flotte-premium"],
  },
  {
    slug: "location-longue-duree",
    icon: "fa-calendar-week",
    title: "Location longue durée",
    tagline: "Formules mensuelles avantageuses",
    desc: "Missions prolongées, remplacement de flotte ou mobilité temporaire — tarifs dégressifs et renouvellement simplifié.",
    highlights: ["Tarifs dégressifs", "Véhicules récents", "Renouvellement simplifié"],
    subFeatures: [
      {
        icon: "fa-tags",
        title: "Tarifs mensuels",
        desc: "Conditions préférentielles pour les engagements de 30 jours et plus.",
      },
      {
        icon: "fa-arrows-rotate",
        title: "Renouvellement facile",
        desc: "Prolongation ou changement de véhicule via votre interlocuteur.",
      },
      {
        icon: "fa-building",
        title: "Pack entreprise",
        desc: "Combinable avec l'offre B2B et la facturation consolidée.",
      },
    ],
    cta: { label: "Demander un devis", href: "/support" },
    relatedSlugs: ["solutions-entreprises", "flotte-premium"],
  },
  {
    slug: "assurance-protection",
    icon: "fa-shield-halved",
    title: "Assurance & protection",
    tagline: "Roulez couvert, en toute clarté",
    desc: "Couverture de base incluse et options pour réduire la franchise ou étendre la protection conducteur.",
    highlights: ["Assistance routière", "Options sans franchise", "Contrat numérique"],
    subFeatures: [
      {
        icon: "fa-file-contract",
        title: "Contrat numérique",
        desc: "Signature et archivage dans votre espace client.",
      },
      {
        icon: "fa-car-burst",
        title: "Options renforcées",
        desc: "Réduction de franchise, bris de glace, vol — au choix à la réservation.",
      },
      {
        icon: "fa-truck-medical",
        title: "Assistance 0 km",
        desc: "Dépannage et remorquage selon les formules sélectionnées.",
      },
    ],
    cta: { label: "Voir les options", href: "/vehicules" },
    relatedSlugs: ["support-client", "flotte-premium"],
  },
  {
    slug: "support-client",
    icon: "fa-headset",
    title: "Support client 24/7",
    tagline: "Une équipe locale, toujours joignable",
    desc: "Chat IA, conseiller humain, ligne téléphonique et base de connaissances en français, anglais et espagnol.",
    highlights: ["Chat & chatbot IA", "Téléphone 24/7", "Base de connaissances"],
    subFeatures: [
      {
        icon: "fa-robot",
        title: "Assistant IA",
        desc: "Réponses instantanées sur les tarifs, délais et documents.",
      },
      {
        icon: "fa-user-headset",
        title: "Conseiller humain",
        desc: "Escalade vers un agent pour les dossiers complexes.",
      },
      {
        icon: "fa-book",
        title: "Centre d'aide",
        desc: "FAQ, guides check-in et politiques d'annulation.",
      },
    ],
    cta: { label: "Accéder au support", href: "/support" },
    relatedSlugs: ["reservation-telephone", "paiement-securise"],
  },
  {
    slug: "paiement-securise",
    icon: "fa-credit-card",
    title: "Paiement sécurisé",
    tagline: "FCFA affichés, zéro frais caché",
    desc: "Réglez en ligne via Stripe ou selon les moyens activés — récapitulatif détaillé avant confirmation.",
    highlights: ["Stripe certifié", "Aucun frais caché", "Facture immédiate"],
    subFeatures: [
      {
        icon: "fa-receipt",
        title: "Récapitulatif détaillé",
        desc: "Location, options, assurance et taxes visibles avant paiement.",
      },
      {
        icon: "fa-mobile",
        title: "Mobile Money",
        desc: "Paiement adapté au marché ivoirien selon configuration.",
      },
      {
        icon: "fa-lock",
        title: "Chiffrement Stripe",
        desc: "Données bancaires non stockées sur nos serveurs.",
      },
    ],
    cta: { label: "Réserver en ligne", href: "/vehicules" },
    relatedSlugs: ["assurance-protection", "support-client"],
  },
  {
    slug: "reseau-agences",
    icon: "fa-map-location-dot",
    title: "Réseau multi-agences",
    tagline: "Près de vous, partout en Côte d'Ivoire",
    desc: "Agences à Abidjan et dans les principales villes — carte interactive, horaires étendus et prise en charge en point physique.",
    highlights: ["Prise en charge en agence", "Carte des points", "Horaires étendus"],
    subFeatures: [
      {
        icon: "fa-map",
        title: "Carte interactive",
        desc: "Localisez l'agence la plus proche de votre position.",
      },
      {
        icon: "fa-city",
        title: "Grandes villes",
        desc: "Abidjan, Bouaké, Yamoussoukro, San-Pédro et extensions.",
      },
      {
        icon: "fa-clock",
        title: "Horaires souples",
        desc: "Créneaux élargis selon l'agence — à confirmer à la réservation.",
      },
    ],
    cta: { label: "Voir la carte", href: "/carte" },
    relatedSlugs: ["flotte-premium", "location-courte-duree"],
  },
];

const OFFERING_BY_SLUG = new Map(SERVICE_OFFERINGS.map((s) => [s.slug, s]));

export function getServiceHref(slug: ServiceSlug): string {
  return `/nos-services/${slug}`;
}

export function buildVehiclesCatalogUrl(params?: ServiceBookingParams): string {
  if (!params) return "/vehicules";
  const sp = new URLSearchParams();
  if (params.rentalType) sp.set("rentalType", params.rentalType);
  if (params.category) sp.set("category", params.category);
  if (params.city) sp.set("city", params.city);
  if (params.start) sp.set("start", params.start);
  if (params.end) sp.set("end", params.end);
  const qs = sp.toString();
  return qs ? `/vehicules?${qs}` : "/vehicules";
}

export function getServiceBookingHref(slug: ServiceSlug): string {
  return buildVehiclesCatalogUrl(SERVICE_BOOKING_BY_SLUG[slug]);
}

/** Fusionne les paramètres catalogue d'une offre dans un lien /vehicules existant */
export function resolveServiceCtaHref(href: string, slug: ServiceSlug): string {
  if (!href.startsWith("/vehicules")) return href;
  const [path, query = ""] = href.split("?");
  if (path !== "/vehicules") return href;
  const sp = new URLSearchParams(query);
  const preset = SERVICE_BOOKING_BY_SLUG[slug];
  if (preset?.rentalType && !sp.has("rentalType")) sp.set("rentalType", preset.rentalType);
  if (preset?.category && !sp.has("category")) sp.set("category", preset.category);
  if (preset?.city && !sp.has("city")) sp.set("city", preset.city);
  if (preset?.start && !sp.has("start")) sp.set("start", preset.start);
  if (preset?.end && !sp.has("end")) sp.set("end", preset.end);
  const qs = sp.toString();
  return qs ? `${path}?${qs}` : path;
}

export const SERVICES_DROPDOWN_ENTRIES: NavMenuEntry[] = [
  ...NAV_SERVICE_SLUGS.map((slug) => {
    const s = OFFERING_BY_SLUG.get(slug)!;
    return { type: "link" as const, href: getServiceHref(slug), label: s.title };
  }),
  { type: "divider" },
  { type: "link", href: "/nos-services", label: "Tous les services" },
  { type: "link", href: "/carte", label: "Carte des agences" },
  { type: "divider" },
  { type: "link", href: "/#destinations", label: "Nos agences" },
  { type: "link", href: "/#how", label: "Comment ça marche" },
  { type: "link", href: "/support", label: "Centre d'aide" },
];

export function parseCatalogRentalType(
  value: string | null | undefined,
): RentalType | undefined {
  if (value === "horaire" || value === "journaliere") return value;
  return undefined;
}

export function getServiceBySlug(slug: string): ServiceOffering | undefined {
  return OFFERING_BY_SLUG.get(slug as ServiceSlug);
}

export function getAllServiceSlugs(): ServiceSlug[] {
  return SERVICE_OFFERINGS.map((s) => s.slug);
}

/** @deprecated Utiliser SERVICE_OFFERINGS — conservé pour sections legacy */
export const exclusiveFeatures: ServiceBlock[] = [
  {
    icon: "fa-phone-volume",
    title: "Réservation sans smartphone",
    desc: getServiceBySlug("reservation-telephone")!.desc,
    highlights: getServiceBySlug("reservation-telephone")!.highlights,
  },
  {
    icon: "fa-clock",
    title: "Location horaire flexible",
    desc: getServiceBySlug("location-horaire")!.desc,
    highlights: getServiceBySlug("location-horaire")!.highlights,
  },
];

export const premiumFleet: ServiceBlock = {
  icon: getServiceBySlug("flotte-premium")!.icon,
  title: getServiceBySlug("flotte-premium")!.title,
  desc: getServiceBySlug("flotte-premium")!.desc,
  highlights: getServiceBySlug("flotte-premium")!.highlights,
};

export const chauffeurService: ServiceBlock = {
  icon: getServiceBySlug("chauffeur-premium")!.icon,
  title: getServiceBySlug("chauffeur-premium")!.title,
  desc: getServiceBySlug("chauffeur-premium")!.desc,
  highlights: getServiceBySlug("chauffeur-premium")!.highlights,
};

export const tailorMade: ServiceBlock = {
  icon: getServiceBySlug("services-sur-mesure")!.icon,
  title: getServiceBySlug("services-sur-mesure")!.title,
  desc: getServiceBySlug("services-sur-mesure")!.desc,
  highlights: getServiceBySlug("services-sur-mesure")!.highlights,
};

export const coreServices: ServiceBlock[] = SERVICE_OFFERINGS.filter((s) =>
  [
    "location-courte-duree",
    "location-longue-duree",
    "assurance-protection",
    "support-client",
    "paiement-securise",
    "reseau-agences",
  ].includes(s.slug),
).map((s) => ({
  icon: s.icon,
  title: s.title,
  desc: s.desc,
  highlights: s.highlights,
}));

export const whyGoRide = [
  {
    icon: "fa-lock",
    title: "Qualité & sécurité",
    desc: "Véhicules contrôlés, assurance tous risques et contrats transparents.",
  },
  {
    icon: "fa-sliders",
    title: "Flexibilité",
    desc: "Réservation en ligne ou par téléphone, modification et options à la carte.",
  },
  {
    icon: "fa-location-dot",
    title: "Support local",
    desc: "Équipes basées en Côte d'Ivoire, assistance réactive 24h/24.",
  },
];

export const processSteps = [
  {
    step: "01",
    title: "Choisissez votre formule",
    desc: "Véhicule seul, avec chauffeur ou location horaire — filtrez par ville et dates.",
  },
  {
    step: "02",
    title: "Personnalisez",
    desc: "Options, lieu de prise en charge, assurance et tarif final en FCFA.",
  },
  {
    step: "03",
    title: "Partez sereinement",
    desc: "Confirmation immédiate, retrait en agence ou prise en charge selon le service.",
  },
];
