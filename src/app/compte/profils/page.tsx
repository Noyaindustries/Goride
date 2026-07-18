import type { Metadata } from "next";
import { AccountProfiles } from "@/components/compte/AccountProfiles";

export const metadata: Metadata = {
  title: "Profils",
  description: "Profils personnel et professionnel GoRide — bascule et facturation.",
};

export default function ProfilsPage() {
  return <AccountProfiles />;
}
