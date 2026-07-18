export type AdminPanel =
  | "overview"
  | "bookings"
  | "fleet"
  | "clients"
  | "marketplace"
  | "inbox"
  | "hr"
  | "dashboard"
  | "finance"
  | "maintenance"
  | "settings"
  | "security"
  | "identity"
  | "promotions";

export const panelMeta: Record<AdminPanel, { label: string; breadcrumb: string }> = {
  overview: { label: "Vue d'ensemble", breadcrumb: "Vue d'ensemble" },
  bookings: { label: "Réservations", breadcrumb: "Réservations" },
  fleet: { label: "Flotte", breadcrumb: "Flotte véhicules" },
  clients: { label: "Clients", breadcrumb: "Gestion clients" },
  marketplace: { label: "Marketplace", breadcrumb: "Analytics marketplace" },
  inbox: { label: "Boîte de réception", breadcrumb: "Demandes clients" },
  hr: { label: "RH · Chauffeurs", breadcrumb: "Assignation chauffeurs GoRide" },
  dashboard: { label: "Dashboard", breadcrumb: "Dashboard opérationnel" },
  finance: { label: "Gestion Financière", breadcrumb: "Gestion financière" },
  maintenance: { label: "Maintenance", breadcrumb: "Maintenance & entretien" },
  settings: { label: "Paramètres", breadcrumb: "Paramètres plateforme" },
  security: { label: "Sécurité", breadcrumb: "Sécurité & accès" },
  identity: { label: "Identité KYC", breadcrumb: "Vérification d'identité" },
  promotions: { label: "Promotions", breadcrumb: "Codes promo & fidélité" },
};

export type KpiCard = {
  icon: "gold" | "success" | "warning" | "info" | "danger";
  value: string;
  label: string;
  delta: string;
  deltaType: "up" | "down" | "flat";
};

/** @deprecated Utiliser buildOverviewKpis avec données API */
export const dashboardKpis: KpiCard[] = [
  { icon: "gold", value: "—", label: "Véhicules", delta: "Chargement…", deltaType: "flat" },
  { icon: "success", value: "—", label: "Réservations", delta: "—", deltaType: "flat" },
  { icon: "warning", value: "—", label: "Clients", delta: "—", deltaType: "flat" },
  { icon: "info", value: "—", label: "Revenus", delta: "—", deltaType: "flat" },
];

export const financeKpis: KpiCard[] = dashboardKpis;
export const maintenanceKpis: KpiCard[] = dashboardKpis;
