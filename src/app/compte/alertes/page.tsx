import type { Metadata } from "next";
import { AccountSearchAlerts } from "@/components/compte/AccountSearchAlerts";

export const metadata: Metadata = {
  title: "Alertes recherche",
  description: "Alertes de disponibilité véhicules GoRide.",
};

export default function CompteAlertesPage() {
  return <AccountSearchAlerts />;
}
