import type { SupportLocale } from "@/lib/customer-support/types";

export type FaqArticle = {
  id: string;
  categoryId: string;
  tags: string[];
  question: Record<SupportLocale, string>;
  answer: Record<SupportLocale, string>;
};

export const FAQ_ARTICLES: FaqArticle[] = [
  {
    id: "book-how",
    categoryId: "reservation",
    tags: ["réserver", "book", "reserva", "véhicule", "vehicle"],
    question: {
      fr: "Comment réserver un véhicule sur GoRide ?",
      en: "How do I book a vehicle on GoRide?",
      es: "¿Cómo reservar un vehículo en GoRide?",
    },
    answer: {
      fr: "Choisissez vos dates et votre point de départ, sélectionnez un véhicule disponible, personnalisez options et assurances à l'étape 2, puis validez le paiement de l'acompte en ligne.",
      en: "Pick your dates and pickup point, select an available vehicle, customize options and insurance at step 2, then pay the deposit online.",
      es: "Elija fechas y punto de salida, seleccione un vehículo disponible, personalice opciones y seguros en el paso 2 y pague el depósito en línea.",
    },
  },
  {
    id: "book-modify",
    categoryId: "reservation",
    tags: ["modifier", "change", "cambiar", "annulation", "cancel"],
    question: {
      fr: "Puis-je modifier ou annuler ma réservation ?",
      en: "Can I change or cancel my booking?",
      es: "¿Puedo modificar o cancelar mi reserva?",
    },
    answer: {
      fr: "Oui : deux modifications gratuites sont possibles jusqu'à 48 h avant le départ (selon conditions). Pour une annulation, contactez le support ou consultez les conditions de votre formule assurance annulation.",
      en: "Yes: two free changes are allowed up to 48 h before pickup (terms apply). For cancellation, contact support or check your cancellation insurance terms.",
      es: "Sí: dos cambios gratuitos hasta 48 h antes de la salida (según condiciones). Para cancelar, contacte soporte o revise su seguro de cancelación.",
    },
  },
  {
    id: "pay-deposit",
    categoryId: "payment",
    tags: ["paiement", "payment", "pago", "stripe", "acompte", "deposit"],
    question: {
      fr: "Comment fonctionne le paiement et l'acompte ?",
      en: "How do payments and the deposit work?",
      es: "¿Cómo funcionan el pago y el depósito?",
    },
    answer: {
      fr: "Un acompte est réglé en ligne (Stripe) à la réservation. Le solde et d'éventuels frais (carburant, dommages) sont traités au retour du véhicule selon le check-out digital.",
      en: "A deposit is paid online (Stripe) when booking. The balance and any fees (fuel, damage) are handled at return via digital checkout.",
      es: "Un depósito se paga en línea (Stripe) al reservar. El saldo y posibles cargos (combustible, daños) se gestionan en la devolución con check-out digital.",
    },
  },
  {
    id: "pickup-docs",
    categoryId: "pickup",
    tags: ["permis", "license", "licencia", "pièce", "identité", "check-in"],
    question: {
      fr: "Quels documents pour la prise en main ?",
      en: "What documents are required at pickup?",
      es: "¿Qué documentos se necesitan en la recogida?",
    },
    answer: {
      fr: "Permis de conduire valide, pièce d'identité et carte bancaire au nom du conducteur principal. La prise en main digitale (inspection, contrat, clé) se fait depuis « Prise en main » sur votre réservation.",
      en: "Valid driving license, ID and payment card in the main driver's name. Digital check-in (inspection, contract, key) is done from « Pickup » on your booking.",
      es: "Permiso de conducir válido, identificación y tarjeta a nombre del conductor principal. El check-in digital se hace desde « Recogida » en su reserva.",
    },
  },
  {
    id: "rental-active",
    categoryId: "rental",
    tags: ["location", "rental", "gps", "verrou", "lock", "pendant"],
    question: {
      fr: "Que puis-je faire pendant la location ?",
      en: "What can I do during the rental?",
      es: "¿Qué puedo hacer durante el alquiler?",
    },
    answer: {
      fr: "Depuis « Pendant la location » : verrouillage distant, navigation GPS, alertes carburant/trafic, et assistance routière 24/7 si vous l'avez souscrite (SOS géolocalisé).",
      en: "From « During rental »: remote lock, GPS navigation, fuel/traffic alerts, and 24/7 roadside assistance if subscribed (geo SOS).",
      es: "Desde « Durante el alquiler »: bloqueo remoto, GPS, alertas de combustible/tráfico y asistencia en carretera 24/7 si está contratada.",
    },
  },
  {
    id: "rental-return",
    categoryId: "rental",
    tags: ["retour", "return", "devolución", "checkout", "dommages"],
    question: {
      fr: "Comment effectuer le retour du véhicule ?",
      en: "How do I return the vehicle?",
      es: "¿Cómo devolver el vehículo?",
    },
    answer: {
      fr: "Utilisez le parcours « Retour du véhicule » : photos d'inspection, analyse des dommages, récapitulatif des frais et facture. Le solde éventuel peut être réglé en ligne.",
      en: "Use the « Vehicle return » flow: inspection photos, damage review, fee summary and invoice. Any balance can be paid online.",
      es: "Use el flujo « Devolución »: fotos, revisión de daños, resumen de cargos y factura. El saldo puede pagarse en línea.",
    },
  },
  {
    id: "insurance-options",
    categoryId: "insurance",
    tags: ["assurance", "insurance", "seguro", "franchise", "tous risques"],
    question: {
      fr: "Quelles assurances et assistances sont proposées ?",
      en: "What insurance and assistance options are available?",
      es: "¿Qué seguros y asistencias hay?",
    },
    answer: {
      fr: "Assurance de base incluse, options tous risques, annulation, vol/bris de glace, assistance 0 km, services additionnels et assistance routière 24/7 — sélectionnables à la réservation.",
      en: "Basic insurance included, plus all-risk, cancellation, theft/glass, zero-km assistance, add-on services and 24/7 roadside — selectable when booking.",
      es: "Seguro básico incluido, más todo riesgo, cancelación, robo/cristales, asistencia 0 km, servicios adicionales y asistencia en carretera 24/7 al reservar.",
    },
  },
  {
    id: "roadside-sos",
    categoryId: "insurance",
    tags: ["panne", "breakdown", "sos", "remorquage", "towing", "urgence"],
    question: {
      fr: "Comment déclencher l'assistance routière ?",
      en: "How do I trigger roadside assistance?",
      es: "¿Cómo activar la asistencia en carretera?",
    },
    answer: {
      fr: "Si vous avez souscrit l'assistance routière 24/7, ouvrez « Pendant la location » et utilisez le panneau SOS (géolocalisation automatique). Sinon, appelez le support téléphonique 24/7.",
      en: "If you subscribed to 24/7 roadside assistance, open « During rental » and use the SOS panel (auto geolocation). Otherwise call 24/7 phone support.",
      es: "Si contrató asistencia 24/7, abra « Durante el alquiler » y use el panel SOS. Si no, llame al soporte telefónico 24/7.",
    },
  },
  {
    id: "account-kyc",
    categoryId: "account",
    tags: ["compte", "account", "cuenta", "identité", "kyc", "vérification"],
    question: {
      fr: "Pourquoi vérifier mon identité ?",
      en: "Why verify my identity?",
      es: "¿Por qué verificar mi identidad?",
    },
    answer: {
      fr: "La vérification d'identité sécurise les locations et peut être requise pour la confirmation instantanée. Suivez le parcours depuis votre compte (pièce, selfie, liveness).",
      en: "Identity verification secures rentals and may be required for instant confirmation. Complete it from your account (ID, selfie, liveness).",
      es: "La verificación de identidad protege los alquileres y puede ser necesaria para confirmación instantánea. Complétela desde su cuenta.",
    },
  },
  {
    id: "support-channels",
    categoryId: "account",
    tags: ["support", "chat", "téléphone", "phone", "aide", "help", "faq"],
    question: {
      fr: "Comment contacter le support GoRide ?",
      en: "How do I contact GoRide support?",
      es: "¿Cómo contactar con el soporte de GoRide?",
    },
    answer: {
      fr: "Chat IA et transfert vers conseiller sur cette page, ligne téléphonique 24/7, ou e-mail support@goride.app. FAQ disponible en français, anglais et espagnol.",
      en: "AI chat and agent handoff on this page, 24/7 phone line, or email support@goride.app. FAQ in French, English and Spanish.",
      es: "Chat IA y agente en esta página, teléfono 24/7 o support@goride.app. FAQ en francés, inglés y español.",
    },
  },
];

export function getFaqArticle(id: string): FaqArticle | undefined {
  return FAQ_ARTICLES.find((a) => a.id === id);
}
