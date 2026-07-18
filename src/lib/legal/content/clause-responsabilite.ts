import { buildLegalDocument } from "@/lib/legal/content/build";

export const clauseResponsabilite = buildLegalDocument({
  slug: "clause-responsabilite",
  title: "Clause de responsabilité",
  shortTitle: "Responsabilité",
  description: "Limitations de responsabilité du loueur et du site.",
  category: "recommended",
  lastUpdated: "2026-05-21",
  sections: [
    {
      id: "site",
      title: "1. Site et informations",
      paragraphs: [
        "{{legalName}} met à jour les informations du Site avec soin mais ne garantit pas l'absence d'erreur sur les descriptifs véhicules ou disponibilités en temps réel. Les photos sont non contractuelles.",
      ],
    },
    {
      id: "indirect",
      title: "2. Dommages indirects",
      paragraphs: [
        "Dans les limites autorisées par la loi, {{legalName}} n'est pas responsable des pertes indirectes (perte de chiffre d'affaires, de données, d'image) liées à l'utilisation du Site ou d'un retard indépendant de sa volonté.",
      ],
    },
    {
      id: "tierces",
      title: "3. Services tiers",
      paragraphs: [
        "Les liens vers des sites tiers ou les services de paiement/externalisés relèvent de leur propre responsabilité. {{appName}} n'est pas partie aux litiges entre le client et un prestataire externe sauf obligation légale.",
      ],
    },
    {
      id: "objets",
      title: "4. Effets personnels",
      paragraphs: [
        "Les objets laissés dans le véhicule ne sont pas couverts. Le locataire veille à ne rien laisser à la restitution.",
      ],
    },
    {
      id: "force",
      title: "5. Force majeure",
      paragraphs: [
        "Aucune partie n'est responsable de l'inexécution due à un événement de force majeure au sens du droit applicable.",
      ],
    },
  ],
});
