import { buildLegalDocument } from "@/lib/legal/content/build";
import { LEGAL_PRIVACY_VERSION } from "@/lib/legal/versions";

export const politiqueConfidentialite = buildLegalDocument({
  slug: "politique-confidentialite",
  title: "Politique de confidentialité",
  shortTitle: "Confidentialité",
  description:
    "Traitement des données personnelles, bases légales, durées de conservation et droits des personnes.",
  category: "mandatory",
  lastUpdated: "2026-05-21",
  version: LEGAL_PRIVACY_VERSION,
  sections: [
    {
      id: "responsable",
      title: "1. Responsable du traitement",
      paragraphs: [
        "Le responsable du traitement est {{legalName}}, {{address}} — contact : {{email}} — DPO : {{dpoEmail}}.",
      ],
    },
    {
      id: "donnees",
      title: "2. Données collectées",
      paragraphs: [
        "Nous collectons notamment : identité et coordonnées (nom, e-mail, téléphone), données de compte, permis et pièce d'identité (vérification), historique de réservations et paiements, données de géolocalisation liées au service (avec consentement lorsque requis), journaux techniques, échanges avec le support, préférences cookies et consentements.",
      ],
    },
    {
      id: "finalites",
      title: "3. Finalités et bases légales",
      paragraphs: [
        "Exécution du contrat de location et gestion du compte ; respect d'obligations légales (facturation, lutte anti-fraude) ; intérêt légitime (sécurité, amélioration du service) ; consentement pour les communications marketing et cookies non essentiels.",
        "Les données d'identité sont traitées pour vérifier l'éligibilité à la conduite et prévenir la fraude.",
      ],
    },
    {
      id: "duree",
      title: "4. Durées de conservation",
      paragraphs: [
        "Données de compte : durée de la relation contractuelle + 3 ans à des fins de preuve et prospection B2C (sauf opposition). Données comptables : 10 ans. Journaux de sécurité : jusqu'à 12 mois. Données de consentement cookies : 13 mois renouvelables.",
      ],
    },
    {
      id: "destinataires",
      title: "5. Destinataires et transferts",
      paragraphs: [
        "Les données peuvent être communiquées aux prestataires strictement nécessaires (hébergement, paiement Stripe, SMS/e-mail, support). Des transferts hors Côte d'Ivoire/UE peuvent avoir lieu avec garanties appropriées (clauses contractuelles types, décision d'adéquation) lorsque requis.",
      ],
    },
    {
      id: "securite",
      title: "6. Sécurité",
      paragraphs: [
        "Mesures techniques et organisationnelles : chiffrement des échanges (HTTPS), contrôle d'accès, journalisation, limitation des droits administrateur. Aucun système n'étant infaillible, nous vous invitons à protéger vos identifiants.",
      ],
    },
    {
      id: "droits",
      title: "7. Vos droits",
      paragraphs: [
        "Selon votre situation, vous pouvez demander l'accès, la rectification, l'effacement, la limitation, l'opposition, la portabilité, et retirer votre consentement. Pour l'UE/EEE : droit d'introduire une réclamation auprès de l'autorité de protection des données compétente.",
        "Exercice des droits : {{dpoEmail}} ou via l'espace compte (export / demande de suppression). Réponse sous 30 jours en principe.",
      ],
    },
    {
      id: "rgpd",
      title: "8. Clients situés dans l'Union européenne",
      paragraphs: [
        "Lorsque le RGPD s'applique, nous documentons les traitements, réalisons des analyses d'impact si nécessaire et tenons un registre des activités. Les sous-traitants sont liés par des accords conformes à l'article 28 du RGPD.",
        `Version : ${LEGAL_PRIVACY_VERSION}.`,
      ],
    },
  ],
});
