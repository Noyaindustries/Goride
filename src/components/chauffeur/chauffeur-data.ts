export type ChauffeurPanel =
  | "overview"
  | "missions"
  | "planning"
  | "availability"
  | "earnings"
  | "documents"
  | "notifications"
  | "profile"
  | "help";

export const chauffeurPanelMeta: Record<
  ChauffeurPanel,
  { label: string; breadcrumb: string; tag: string }
> = {
  overview: { label: "Tableau de bord", breadcrumb: "Espace chauffeur", tag: "Premium" },
  missions: { label: "Missions", breadcrumb: "Mes missions", tag: "Opérations" },
  planning: { label: "Planning", breadcrumb: "Agenda missions", tag: "Calendrier" },
  availability: { label: "Disponibilité", breadcrumb: "Statut en ligne", tag: "Planning" },
  earnings: { label: "Revenus", breadcrumb: "Mes revenus", tag: "Finance" },
  documents: { label: "Documents", breadcrumb: "Conformité", tag: "Administratif" },
  notifications: { label: "Notifications", breadcrumb: "Alertes", tag: "Activité" },
  profile: { label: "Profil pro", breadcrumb: "Mon profil chauffeur", tag: "Identité" },
  help: { label: "Aide", breadcrumb: "Support chauffeur", tag: "Assistance" },
};
