import { buildLegalDocument } from "@/lib/legal/content/build";
import { LEGAL_CGU_VERSION } from "@/lib/legal/versions";

export const conditionsUtilisation = buildLegalDocument({
  slug: "conditions-utilisation",
  title: "Conditions Générales d'Utilisation",
  shortTitle: "CGU",
  description: "Règles d'accès et d'utilisation du site et des services en ligne {{appName}}.",
  category: "mandatory",
  lastUpdated: "2026-05-21",
  version: LEGAL_CGU_VERSION,
  sections: [
    {
      id: "acces",
      title: "1. Accès au service",
      paragraphs: [
        "Le Site permet de consulter le catalogue, réserver un véhicule, gérer son compte, effectuer des paiements sécurisés et suivre une location (check-in digital, assistance).",
        "L'accès nécessite une connexion Internet et un navigateur récent. {{legalName}} peut suspendre l'accès pour maintenance, sécurité ou force majeure.",
      ],
    },
    {
      id: "compte",
      title: "2. Compte utilisateur",
      paragraphs: [
        "L'utilisateur fournit des informations exactes lors de l'inscription et les met à jour. Les identifiants sont personnels et confidentiels ; toute activité réalisée via le compte est présumée effectuée par le titulaire.",
        "{{legalName}} peut suspendre ou clôturer un compte en cas de fraude, de non-paiement, de violation des CGU/CGL ou de comportement abusif.",
      ],
    },
    {
      id: "comportement",
      title: "3. Comportements interdits",
      paragraphs: [
        "Il est interdit de : contourner les mesures de sécurité, extraire massivement des données, usurper l'identité d'un tiers, publier des contenus illicites, perturber le fonctionnement du Site ou utiliser des robots non autorisés.",
        "Toute tentative de fraude (paiement, identité, permis) sera signalée aux autorités compétentes le cas échéant.",
      ],
    },
    {
      id: "pi",
      title: "4. Propriété intellectuelle",
      paragraphs: [
        "Le Site, ses contenus et logiciels sont la propriété de {{legalName}} ou de ses partenaires. Une licence limitée, non exclusive et révocable est accordée pour un usage personnel lié à la location.",
      ],
    },
    {
      id: "disponibilite",
      title: "5. Disponibilité et responsabilité",
      paragraphs: [
        "{{legalName}} s'efforce d'assurer la disponibilité du Site mais ne garantit pas l'absence d'interruption. La responsabilité liée à l'utilisation du Site est détaillée dans la Clause de responsabilité.",
        `Version CGU : ${LEGAL_CGU_VERSION}.`,
      ],
    },
    {
      id: "donnees",
      title: "6. Données personnelles",
      paragraphs: [
        "Le traitement des données est décrit dans la Politique de confidentialité. L'utilisateur peut gérer certains consentements depuis son espace compte.",
      ],
    },
    {
      id: "droit",
      title: "7. Droit applicable",
      paragraphs: [
        "Les CGU sont régies par le {{applicableLaw}}. Litiges : {{jurisdiction}}, après tentative de résolution amiable.",
      ],
    },
  ],
});
