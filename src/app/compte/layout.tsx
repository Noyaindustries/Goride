import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountLayoutClient } from "@/components/compte/AccountLayoutClient";

export const metadata: Metadata = {
  title: "Mon compte",
  description: "Espace client GoRide — réservations, identité, sécurité et fidélité.",
};

export default function CompteLayout({ children }: { children: ReactNode }) {
  return <AccountLayoutClient>{children}</AccountLayoutClient>;
}
