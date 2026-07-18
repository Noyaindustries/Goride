export type HostPanel =
  | "overview"
  | "vehicles"
  | "publish"
  | "bookings"
  | "earnings"
  | "profile";

export const hostPanelMeta: Record<
  HostPanel,
  { label: string; breadcrumb: string; tag: string }
> = {
  overview: { label: "Tableau de bord", breadcrumb: "Espace hôte", tag: "Partenaire" },
  vehicles: { label: "Mes véhicules", breadcrumb: "Flotte personnelle", tag: "Annonces" },
  publish: { label: "Mettre en ligne", breadcrumb: "Nouvelle annonce", tag: "Publication" },
  bookings: { label: "Réservations", breadcrumb: "Locations reçues", tag: "Activité" },
  earnings: { label: "Revenus", breadcrumb: "Mes gains", tag: "Finance" },
  profile: { label: "Mon profil", breadcrumb: "Compte hôte", tag: "Paramètres" },
};
