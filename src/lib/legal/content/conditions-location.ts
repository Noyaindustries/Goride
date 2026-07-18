import { buildLegalDocument } from "@/lib/legal/content/build";
import { LEGAL_CGL_VERSION } from "@/lib/legal/versions";

export const conditionsLocation = buildLegalDocument({
  slug: "conditions-location",
  title: "Conditions Générales de Location",
  shortTitle: "CGL",
  description:
    "Conditions contractuelles applicables à toute location de véhicule via {{appName}}.",
  category: "mandatory",
  lastUpdated: "2026-05-21",
  version: LEGAL_CGL_VERSION,
  sections: [
    {
      id: "objet",
      title: "1. Objet et champ d'application",
      paragraphs: [
        "Les présentes Conditions Générales de Location (CGL) régissent la mise à disposition de véhicules par {{legalName}} via le Site {{appName}}, ainsi que les services associés (réservation en ligne, paiement, assistance, état des lieux digital).",
        "Toute réservation implique l'acceptation sans réserve des CGL, de la politique de confidentialité et, le cas échéant, des options souscrites (assurance, services additionnels). En cas de contradiction, les conditions particulières communiquées lors de la confirmation prévalent.",
      ],
    },
    {
      id: "reservation",
      title: "2. Réservation et confirmation",
      paragraphs: [
        "La réservation est effectuée en ligne après création d'un compte client. Les tarifs affichés sont indiqués en francs CFA (FCFA), toutes taxes comprises (TTC) lorsque la mention TTC est indiquée sur le devis.",
        "La réservation devient ferme après validation du paiement de l'acompte ou du montant exigé, et confirmation par {{appName}} (automatique ou manuelle selon le type de véhicule). Un récapitulatif (dates, lieu, véhicule, montant, caution) est disponible dans l'espace client.",
      ],
    },
    {
      id: "conducteur",
      title: "3. Conditions du conducteur",
      paragraphs: [
        "Le locataire et tout conducteur additionnel doivent être âgés d'au moins 21 ans (23 ans pour certaines catégories premium), détenir un permis de conduire valide depuis au moins 1 an (2 ans pour les véhicules premium) et présenter une pièce d'identité en cours de validité.",
        "Une vérification d'identité et du permis peut être exigée avant la remise des clés. {{appName}} se réserve le droit de refuser une location en cas de dossier incomplet, de suspension de permis ou de risque frauduleux.",
      ],
    },
    {
      id: "caution",
      title: "4. Caution et dépôt de garantie",
      paragraphs: [
        "Une caution (empreinte bancaire ou dépôt) peut être exigée selon la catégorie du véhicule. Son montant est indiqué avant paiement. Elle couvre notamment les dommages non couverts, le carburant manquant, les contraventions, les frais de nettoyage exceptionnels ou de retard.",
        "La caution est libérée sous 7 à 14 jours ouvrés après restitution conforme du véhicule et clôture de l'état des lieux de retour, déduction faite des sommes dues.",
      ],
    },
    {
      id: "duree",
      title: "5. Durée, kilométrage et prolongation",
      paragraphs: [
        "La location court pour la durée convenue (horaire, journalière ou forfait). Toute prolongation doit être demandée avant l'heure de retour et validée par {{appName}}.",
        "Un forfait kilométrique peut s'appliquer ; le kilométrage excédentaire est facturé au tarif en vigueur communiqué lors de la réservation.",
      ],
    },
    {
      id: "carburant",
      title: "6. Carburant et entretien",
      paragraphs: [
        "Le véhicule est remis avec un niveau de carburant ou de charge indiqué sur l'état des lieux de départ. Le locataire doit le restituer au même niveau, faute de quoi un forfait de remise en état sera facturé.",
        "Le locataire signale toute anomalie mécanique ou voyant allumé sans délai via l'assistance. L'entretien courant (hors usure normale) reste à la charge du loueur.",
      ],
    },
    {
      id: "assurance",
      title: "7. Assurance et responsabilité",
      paragraphs: [
        "Une assurance de base est incluse ou proposée lors de la réservation (voir Politique d'assurance). Le locataire reste responsable de la franchise, des exclusions et des dommages causés par une utilisation non conforme aux CGL.",
        "En cas de sinistre, le locataire contacte immédiatement {{appName}} et les autorités compétentes, ne quitte pas les lieux sans accord sauf urgence, et complète le constat amiable lorsque requis.",
      ],
    },
    {
      id: "usage",
      title: "8. Utilisations interdites",
      paragraphs: [
        "Sont notamment interdits : sous-location, usage hors route autorisée, transport rémunéré de personnes sans licence, compétition, conduite sous influence d'alcool ou de stupéfiants, transport de matières dangereuses illégales, franchissement de frontières non autorisé.",
        "Le non-respect de ces interdictions peut entraîner la résiliation immédiate de la location, la conservation de la caution et des poursuites.",
      ],
    },
    {
      id: "retard",
      title: "9. Retard, restitution et pénalités",
      paragraphs: [
        "Tout retard de restitution peut entraîner une facturation complémentaire (journée ou heure supplémentaire) et des frais de recherche du véhicule après 2 heures de retard non signalé.",
        "Le véhicule doit être restitué à l'agence ou au point convenu, dans l'état constaté au départ (hors usure normale), avec clés, documents et accessoires.",
      ],
    },
    {
      id: "annulation",
      title: "10. Annulation",
      paragraphs: [
        "Les modalités d'annulation et de remboursement sont détaillées dans la Politique d'annulation et de remboursement. En résumé : annulation gratuite possible jusqu'à 48 h avant le départ pour les offres flexibles ; au-delà, des frais ou l'acompte peuvent être retenus.",
      ],
    },
    {
      id: "litiges",
      title: "11. Litiges et droit applicable",
      paragraphs: [
        "Les CGL sont régies par le {{applicableLaw}}. En cas de litige, les parties recherchent une solution amiable. À défaut, compétence exclusive des {{jurisdiction}}, sous réserve des dispositions impératives protectrices du consommateur le cas échéant.",
        `Version en vigueur : ${LEGAL_CGL_VERSION} (voir pied de page du Site).`,
      ],
    },
  ],
});
