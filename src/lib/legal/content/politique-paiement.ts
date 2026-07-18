import { buildLegalDocument } from "@/lib/legal/content/build";

export const politiquePaiement = buildLegalDocument({
  slug: "politique-paiement",
  title: "Politique de paiement sécurisé",
  shortTitle: "Paiement",
  description: "Moyens de paiement, sécurité et lutte anti-fraude.",
  category: "recommended",
  lastUpdated: "2026-05-21",
  sections: [
    {
      id: "moyens",
      title: "1. Moyens de paiement",
      paragraphs: [
        "Selon les offres : cartes bancaires (Visa, Mastercard) via Stripe, Mobile Money (opérateurs partenaires), virement bancaire ou crypto pour certains contrats entreprise. Les moyens disponibles sont affichés au moment du paiement.",
      ],
    },
    {
      id: "securite",
      title: "2. Sécurité",
      paragraphs: [
        "Les paiements par carte sont traités par Stripe (certification PCI-DSS). {{appName}} ne stocke pas les numéros de carte complets. Les échanges sont chiffrés (TLS).",
      ],
    },
    {
      id: "acompte",
      title: "3. Acompte et solde",
      paragraphs: [
        "Un acompte peut être exigé à la réservation ; le solde et la caution sont réglés selon les instructions de confirmation. Les montants sont détaillés en FCFA TTC sur le devis.",
      ],
    },
    {
      id: "fraude",
      title: "4. Anti-fraude",
      paragraphs: [
        "Des contrôles automatiques et manuels peuvent être effectués (vérif. identité, cohérence des données). En cas de suspicion, la transaction peut être suspendue et le compte bloqué le temps de l'analyse.",
      ],
    },
    {
      id: "litiges",
      title: "5. Contestation",
      paragraphs: [
        "Pour toute contestation de débit, contactez {{email}} dans les meilleurs délais avec votre numéro de réservation. Pour les cartes, vous pouvez également contacter votre émetteur.",
      ],
    },
  ],
});
