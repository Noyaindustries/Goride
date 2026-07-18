import { buildLegalDocument } from "@/lib/legal/content/build";

export const mentionsLegales = buildLegalDocument({
  slug: "mentions-legales",
  title: "Mentions légales",
  shortTitle: "Mentions légales",
  description:
    "Informations légales obligatoires sur l'éditeur du site, l'hébergement et les contacts.",
  category: "mandatory",
  lastUpdated: "2026-05-21",
  sections: [
    {
      id: "editeur",
      title: "Éditeur du site",
      paragraphs: [
        "Le site {{appName}} (ci-après « le Site ») est édité par {{legalName}}, {{legalForm}}, au capital social de {{shareCapital}}.",
        "Immatriculation au RCCM : {{rccm}}. Numéro de Compte Contribuable (NCC) : {{taxId}}.",
        "Siège social : {{address}}.",
        "Téléphone : {{phone}} — Courriel : {{email}}.",
        "Directeur de la publication : {{publisher}}.",
      ],
    },
    {
      id: "hebergeur",
      title: "Hébergement",
      paragraphs: [
        "Le Site est hébergé par {{hostName}}, dont le siège est situé {{hostAddress}}.",
        "Pour toute question technique relative à l'hébergement, l'éditeur peut être contacté à l'adresse {{email}}.",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      paragraphs: [
        "Pour toute demande d'information, réclamation ou exercice de droits relatifs aux données personnelles, vous pouvez contacter {{legalName}} à {{email}} ou par téléphone au {{phone}}.",
        "Délégué à la protection des données (DPO) : {{dpoEmail}}.",
      ],
    },
    {
      id: "propriete",
      title: "Propriété intellectuelle",
      paragraphs: [
        "L'ensemble des éléments du Site (textes, visuels, logos, logiciels, bases de données, structure) est protégé par le droit de la propriété intellectuelle. Toute reproduction ou représentation non autorisée est interdite.",
        "Les marques et logos mentionnés appartiennent à leurs titulaires respectifs.",
      ],
    },
    {
      id: "avertissement",
      title: "Avertissement",
      paragraphs: [
        "Les présentes mentions ont une valeur d'information. {{legalName}} recommande de les faire valider par un conseil juridique local avant toute exploitation commerciale définitive.",
        "Droit applicable aux informations légales du Site : {{applicableLaw}}.",
      ],
    },
  ],
});
