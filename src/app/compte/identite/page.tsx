import type { Metadata } from "next";
import { AccountIdentity } from "@/components/compte/AccountIdentity";

export const metadata: Metadata = {
  title: "Identité (KYC)",
  description: "Vérification d'identité GoRide — document, selfie et adresse.",
};

export default function IdentitePage() {
  return <AccountIdentity />;
}
