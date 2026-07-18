import type { AdminPanel } from "@/components/admin/admin-data";

/** Mappe les ancres d'alerte (#bookings, etc.) vers un panneau admin. */
export function alertHrefToPanel(href: string | undefined): AdminPanel | null {
  if (!href) return null;
  const key = href.replace(/^#/, "").toLowerCase();
  const map: Record<string, AdminPanel> = {
    bookings: "bookings",
    booking: "bookings",
    fleet: "fleet",
    maintenance: "maintenance",
    finance: "finance",
    security: "security",
    identity: "identity",
    kyc: "identity",
    agencies: "fleet",
    clients: "clients",
    promotions: "promotions",
    inbox: "inbox",
    contact: "inbox",
    support: "inbox",
    gdpr: "inbox",
    dashboard: "dashboard",
    settings: "settings",
  };
  return map[key] ?? null;
}
