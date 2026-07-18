import type { Metadata } from "next";
import { AccountPrivacy } from "@/components/compte/AccountPrivacy";

export const metadata: Metadata = {
  title: "Confidentialité",
  description: "Consentements RGPD, export de données et droits CCPA GoRide.",
};

export default function ConfidentialitePage() {
  return <AccountPrivacy />;
}
