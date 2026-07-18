import type { SupportLocale } from "@/lib/customer-support/types";

export const LOCALE_LABELS: Record<SupportLocale, string> = {
  fr: "Français",
  en: "English",
  es: "Español",
};

type UiCopy = {
  hubTitle: string;
  hubLead: string;
  tabFaq: string;
  tabChat: string;
  tabPhone: string;
  faqSearch: string;
  faqEmpty: string;
  chatTitle: string;
  chatPlaceholder: string;
  chatSend: string;
  chatAiBadge: string;
  chatLiveBadge: string;
  chatHandoff: string;
  chatHandoffDone: string;
  chatWelcome: string;
  chatSuggestionsTitle: string;
  chatClear: string;
  chatTyping: string;
  chatError: string;
  chatOnline: string;
  chatFooterPhone: string;
  chatFooterEmail: string;
  phoneTitle: string;
  phoneDesc: string;
  phoneCall: string;
  phoneHours: string;
  widgetOpen: string;
  widgetClose: string;
  widgetTitle: string;
  channelsTitle: string;
  multilingueNote: string;
};

const COPY: Record<SupportLocale, UiCopy> = {
  fr: {
    hubTitle: "Support client",
    hubLead:
      "Chat en direct, assistant IA, ligne téléphonique 24/7 et base de connaissances — en français, anglais ou espagnol.",
    tabFaq: "FAQ",
    tabChat: "Chat",
    tabPhone: "Téléphone",
    faqSearch: "Rechercher dans la FAQ…",
    faqEmpty: "Aucun article trouvé. Essayez d'autres mots-clés ou contactez-nous.",
    chatTitle: "Discuter avec GoRide",
    chatPlaceholder: "Posez votre question…",
    chatSend: "Envoyer",
    chatAiBadge: "Assistant IA",
    chatLiveBadge: "Conseiller humain",
    chatHandoff: "Parler à un conseiller",
    chatHandoffDone: "Demande transmise — un conseiller vous répond sous 15 min (24/7).",
    chatWelcome:
      "Bonjour ! Je suis l'assistant GoRide. Posez votre question sur la réservation, le paiement, la prise en main ou l'assistance 24/7.",
    chatSuggestionsTitle: "Questions fréquentes",
    chatClear: "Nouvelle conversation",
    chatTyping: "L'assistant rédige une réponse…",
    chatError: "Impossible d'envoyer le message. Réessayez ou appelez le support 24/7.",
    chatOnline: "En ligne",
    chatFooterPhone: "Appeler le 24/7",
    chatFooterEmail: "E-mail support",
    phoneTitle: "Support téléphonique 24/7",
    phoneDesc: "Modification de réservation, incident, facturation ou urgence routière.",
    phoneCall: "Appeler maintenant",
    phoneHours: "Disponible 24 h/24, 7 j/7",
    widgetOpen: "",
    widgetClose: "Fermer",
    widgetTitle: "Support GoRide",
    channelsTitle: "Canaux disponibles",
    multilingueNote: "Réponses et FAQ disponibles en FR · EN · ES",
  },
  en: {
    hubTitle: "Customer support",
    hubLead:
      "Live chat, AI assistant, 24/7 phone line and knowledge base — in French, English or Spanish.",
    tabFaq: "FAQ",
    tabChat: "Chat",
    tabPhone: "Phone",
    faqSearch: "Search the FAQ…",
    faqEmpty: "No articles found. Try other keywords or contact us.",
    chatTitle: "Chat with GoRide",
    chatPlaceholder: "Type your question…",
    chatSend: "Send",
    chatAiBadge: "AI assistant",
    chatLiveBadge: "Human agent",
    chatHandoff: "Talk to an agent",
    chatHandoffDone: "Request sent — an agent will reply within 15 min (24/7).",
    chatWelcome:
      "Hello! I'm the GoRide assistant. Ask about booking, payment, pickup or 24/7 roadside support.",
    chatSuggestionsTitle: "Popular questions",
    chatClear: "New conversation",
    chatTyping: "Assistant is typing…",
    chatError: "Could not send your message. Try again or call 24/7 support.",
    chatOnline: "Online",
    chatFooterPhone: "Call 24/7",
    chatFooterEmail: "Support email",
    phoneTitle: "24/7 phone support",
    phoneDesc: "Booking changes, incidents, billing or roadside emergencies.",
    phoneCall: "Call now",
    phoneHours: "Available 24 hours a day, 7 days a week",
    widgetOpen: "",
    widgetClose: "Close",
    widgetTitle: "GoRide Support",
    channelsTitle: "Available channels",
    multilingueNote: "Answers and FAQ available in FR · EN · ES",
  },
  es: {
    hubTitle: "Atención al cliente",
    hubLead:
      "Chat en vivo, asistente IA, teléfono 24/7 y base de conocimientos — en francés, inglés o español.",
    tabFaq: "FAQ",
    tabChat: "Chat",
    tabPhone: "Teléfono",
    faqSearch: "Buscar en la FAQ…",
    faqEmpty: "No se encontraron artículos. Pruebe otras palabras o contáctenos.",
    chatTitle: "Chatear con GoRide",
    chatPlaceholder: "Escriba su pregunta…",
    chatSend: "Enviar",
    chatAiBadge: "Asistente IA",
    chatLiveBadge: "Agente humano",
    chatHandoff: "Hablar con un agente",
    chatHandoffDone: "Solicitud enviada — un agente responderá en 15 min (24/7).",
    chatWelcome:
      "¡Hola! Soy el asistente GoRide. Pregunte sobre reservas, pagos, recogida o asistencia 24/7.",
    chatSuggestionsTitle: "Preguntas frecuentes",
    chatClear: "Nueva conversación",
    chatTyping: "El asistente está escribiendo…",
    chatError: "No se pudo enviar el mensaje. Inténtelo de nuevo o llame al soporte 24/7.",
    chatOnline: "En línea",
    chatFooterPhone: "Llamar 24/7",
    chatFooterEmail: "Correo de soporte",
    phoneTitle: "Soporte telefónico 24/7",
    phoneDesc: "Cambios de reserva, incidentes, facturación o urgencias en carretera.",
    phoneCall: "Llamar ahora",
    phoneHours: "Disponible 24 horas al día, 7 días a la semana",
    widgetOpen: "",
    widgetClose: "Cerrar",
    widgetTitle: "Soporte GoRide",
    channelsTitle: "Canales disponibles",
    multilingueNote: "Respuestas y FAQ en FR · EN · ES",
  },
};

export function getUiCopy(locale: SupportLocale): UiCopy {
  return COPY[locale];
}

export const FAQ_CATEGORY_LABELS: Record<
  string,
  Record<SupportLocale, string>
> = {
  reservation: { fr: "Réservation", en: "Booking", es: "Reserva" },
  payment: { fr: "Paiement", en: "Payment", es: "Pago" },
  pickup: { fr: "Prise en main", en: "Pickup", es: "Recogida" },
  rental: { fr: "Pendant la location", en: "During rental", es: "Durante el alquiler" },
  insurance: { fr: "Assurance & assistance", en: "Insurance & assistance", es: "Seguro y asistencia" },
  account: { fr: "Compte", en: "Account", es: "Cuenta" },
};
