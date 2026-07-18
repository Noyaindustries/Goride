import { buildLegalDocument } from "@/lib/legal/content/build";
import { LEGAL_COOKIES_VERSION } from "@/lib/legal/versions";

export const politiqueCookies = buildLegalDocument({
  slug: "politique-cookies",
  title: "Politique de cookies",
  shortTitle: "Cookies",
  description: "Types de cookies, finalités, durées et gestion de vos préférences.",
  category: "mandatory",
  lastUpdated: "2026-05-21",
  version: LEGAL_COOKIES_VERSION,
  sections: [
    {
      id: "definition",
      title: "1. Qu'est-ce qu'un cookie ?",
      paragraphs: [
        "Un cookie est un petit fichier déposé sur votre terminal lors de la visite du Site. Des technologies similaires (localStorage, pixels) peuvent être utilisées pour mémoriser vos préférences.",
      ],
    },
    {
      id: "essentiels",
      title: "2. Cookies strictement nécessaires",
      paragraphs: [
        "Ils permettent l'authentification, la sécurité de session, le panier/réservation en cours et la mémorisation de vos choix de consentement. Ils ne requièrent pas de consentement préalable.",
      ],
    },
    {
      id: "analytics",
      title: "3. Cookies analytics",
      paragraphs: [
        "Avec votre accord, nous pouvons mesurer l'audience (pages vues, parcours) via des outils tels que Google Analytics ou équivalent. Vous pouvez les refuser via la bannière ou les paramètres du compte.",
      ],
    },
    {
      id: "marketing",
      title: "4. Cookies marketing",
      paragraphs: [
        "Avec votre accord, des cookies peuvent servir à la publicité ciblée (ex. Meta Pixel). Ils sont désactivés par défaut sur {{appName}}.",
      ],
    },
    {
      id: "gestion",
      title: "5. Gérer vos préférences",
      paragraphs: [
        "À votre première visite, une bannière vous permet d'accepter, refuser ou personnaliser les cookies non essentiels. Vous pouvez modifier votre choix à tout moment depuis la bannière (réaffichée si vous effacez le stockage local) ou la page Confidentialité du compte.",
        `Version : ${LEGAL_COOKIES_VERSION}.`,
      ],
    },
  ],
});
