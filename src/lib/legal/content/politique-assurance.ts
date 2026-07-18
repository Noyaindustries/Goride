import { buildLegalDocument } from "@/lib/legal/content/build";

export const politiqueAssurance = buildLegalDocument({
  slug: "politique-assurance",
  title: "Politique d'assurance",
  shortTitle: "Assurance",
  description: "Couvertures incluses, options, franchises et exclusions.",
  category: "recommended",
  lastUpdated: "2026-05-21",
  sections: [
    {
      id: "incluse",
      title: "1. Assurance de base",
      paragraphs: [
        "Chaque location inclut ou propose une formule de base couvrant la responsabilité civile et les dommages au véhicule dans les limites du contrat d'assurance du loueur. Le détail des garanties est affiché lors de la réservation.",
      ],
    },
    {
      id: "options",
      title: "2. Options complémentaires",
      paragraphs: [
        "Des options « tous risques », rachat de franchise, protection pneus/vitres ou annulation peuvent être souscrites en ligne. Leurs tarifs sont ajoutés au devis TTC.",
      ],
    },
    {
      id: "franchise",
      title: "3. Franchise",
      paragraphs: [
        "En cas de sinistre responsable, une franchise peut rester à la charge du locataire selon la formule choisie. Le rachat de franchise réduit ou supprime ce reste à charge dans les limites contractuelles.",
      ],
    },
    {
      id: "exclusions",
      title: "4. Exclusions courantes",
      paragraphs: [
        "Sont en principe exclus : conduite sous influence, usage contraire aux CGL, dommages intentionnels, perte de clés par négligence grave, dommages aux jantes/pneus si non couverts, intérieur sali endommagé au-delà de l'usure normale.",
      ],
    },
    {
      id: "conducteur",
      title: "5. Conducteurs additionnels",
      paragraphs: [
        "Tout conducteur non déclaré peut invalider la couverture. Les conducteurs additionnels doivent être enregistrés et vérifiés avant la remise du véhicule.",
      ],
    },
    {
      id: "assistance",
      title: "6. Assistance",
      paragraphs: [
        "Une assistance routière 24/7 peut être souscrite (dépannage, remorquage). En cas d'urgence, contactez le numéro indiqué dans votre espace réservation.",
      ],
    },
  ],
});
