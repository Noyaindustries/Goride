import { buildLegalDocument } from "@/lib/legal/content/build";

export const politiqueAnnulation = buildLegalDocument({
  slug: "politique-annulation",
  title: "Politique d'annulation et de remboursement",
  shortTitle: "Annulation",
  description: "Délais, frais, no-show et cas de force majeure.",
  category: "recommended",
  lastUpdated: "2026-05-21",
  sections: [
    {
      id: "standard",
      title: "1. Annulation par le client",
      paragraphs: [
        "Offre flexible : annulation gratuite jusqu'à 48 heures avant l'heure de prise en charge ; entre 48 h et 24 h, 50 % de l'acompte peut être retenu ; moins de 24 h, l'acompte est non remboursable sauf cas particulier validé par {{appName}}.",
        "Offre non remboursable ou promotionnelle : les conditions spécifiques affichées lors de la réservation prévalent.",
      ],
    },
    {
      id: "noshow",
      title: "2. No-show",
      paragraphs: [
        "En l'absence du client plus de 2 heures après l'heure convenue sans notification, la réservation peut être considérée comme annulée sans remboursement et le véhicule remis à disposition.",
      ],
    },
    {
      id: "loueur",
      title: "3. Annulation par {{appName}}",
      paragraphs: [
        "En cas d'indisponibilité du véhicule (panne, sinistre), {{legalName}} propose un véhicule équivalent ou rembourse les sommes versées.",
      ],
    },
    {
      id: "remboursement",
      title: "4. Modalités de remboursement",
      paragraphs: [
        "Les remboursements sont effectués via le même moyen de paiement lorsque possible, sous 5 à 14 jours ouvrés après validation. Les frais bancaires éventuels imputables à un tiers ne sont pas pris en charge par {{legalName}}.",
      ],
    },
    {
      id: "force",
      title: "5. Force majeure",
      paragraphs: [
        "Événements imprévisibles et irrésistibles (catastrophe naturelle, fermeture administrative, grève généralisée) peuvent donner lieu à report ou avoir, sans indemnité complémentaire, selon analyse au cas par cas.",
      ],
    },
  ],
});
