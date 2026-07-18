# Plan SEA GoRide

Objectif : générer des réservations qualifiées pour la location de voiture en Côte d'Ivoire, avec priorité sur Abidjan, les besoins premium, les locations courtes durées et les demandes avec chauffeur.

## Pré-requis tracking

- Configurer `NEXT_PUBLIC_GA_MEASUREMENT_ID` pour Google Analytics 4.
- Configurer `NEXT_PUBLIC_GOOGLE_ADS_ID` avec l'identifiant Google Ads au format `AW-XXXXXXXXXX`.
- Créer au minimum 3 conversions Google Ads : début de réservation, paiement validé, demande support / téléphone.
- Relier Google Ads à GA4 et importer les conversions principales.
- Vérifier que les tags ne se chargent qu'après consentement cookies analytics/marketing.

## Structure de campagnes

### Recherche - Location voiture Abidjan

- Objectif : réservations directes.
- Landing page : `/vehicules` ou une landing dédiée par ville.
- Mots-clés : location voiture Abidjan, louer voiture Abidjan, location véhicule Côte d'Ivoire, voiture à louer Abidjan, location SUV Abidjan.
- Exclusions : gratuit, occasion, achat, emploi, formation, permis.

### Recherche - Chauffeur premium

- Objectif : demandes qualifiées haut de gamme.
- Landing page : `/nos-services/chauffeur-premium`.
- Mots-clés : chauffeur privé Abidjan, location voiture avec chauffeur Abidjan, chauffeur premium Côte d'Ivoire, transfert aéroport Abidjan.
- Exclusions : taxi pas cher, bus, yango, emploi chauffeur.

### Recherche - Entreprises

- Objectif : leads B2B.
- Landing page : `/nos-services/solutions-entreprises`.
- Mots-clés : location voiture entreprise Abidjan, flotte entreprise Côte d'Ivoire, location longue durée entreprise, véhicule professionnel avec chauffeur.
- Exclusions : particulier pas cher, crédit auto, vente voiture.

### Remarketing

- Audience : visiteurs du catalogue, abandons panier, visiteurs service chauffeur.
- Messages : disponibilité, assistance 24/7, paiement sécurisé, flotte vérifiée.
- Landing page : retour vers `/vehicules` avec les filtres ou vers `/reservation/panier` si un panier existe côté client.

## Annonces de départ

### Location voiture Abidjan

Titres :
- Location voiture Abidjan
- Réservez votre véhicule en ligne
- Flotte vérifiée GoRide
- Paiement sécurisé
- SUV, berline et premium

Descriptions :
- Comparez les véhicules disponibles, choisissez vos dates et réservez en quelques clics avec assistance 24h/24.
- Location de voiture simple et fiable en Côte d'Ivoire. Tarifs lisibles, photos, options et confirmation guidée.

### Chauffeur premium

Titres :
- Chauffeur premium Abidjan
- Transfert aéroport et business
- Voyagez sans conduire
- Service discret et ponctuel

Descriptions :
- Réservez un chauffeur professionnel pour vos rendez-vous, événements et transferts à Abidjan.
- Véhicules premium, accompagnement humain et support disponible avant, pendant et après le trajet.

## Pages à créer ensuite

- `/location-voiture-abidjan` : page SEO/SEA dédiée ville avec FAQ, catégories et CTA catalogue.
- `/location-voiture-avec-chauffeur-abidjan` : page SEA premium avec preuve de confiance et formulaire court.
- `/location-voiture-entreprise-cote-ivoire` : page B2B avec cas d'usage, devis et contact.

## KPI de pilotage

- Taux de conversion catalogue -> réservation.
- Coût par début de réservation.
- Coût par réservation payée.
- Taux d'abandon panier.
- Part mobile, appels téléphoniques et demandes support.
- Requêtes exactes générant des conversions.
