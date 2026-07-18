import type { Metadata } from "next";
import { SupportHubContent } from "@/components/support/SupportHubContent";
import { buildSeoMetadata } from "@/lib/seo/site";

export const metadata: Metadata = buildSeoMetadata({
  title: "Support client GoRide",
  description:
    "Contactez le support GoRide pour une réservation, une location en cours, un paiement ou une demande d'assistance 24h/24.",
  path: "/support",
});

export default function SupportPage() {
  return <SupportHubContent />;
}
