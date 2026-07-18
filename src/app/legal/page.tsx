import type { Metadata } from "next";
import { LegalHub } from "@/components/legal/LegalHub";
import { buildSeoMetadata } from "@/lib/seo/site";

export const metadata: Metadata = buildSeoMetadata({
  title: "Documents juridiques GoRide",
  description:
    "Consultez les mentions légales, conditions de location, CGU, confidentialité, cookies et politiques de GoRide.",
  path: "/legal",
});

export default function LegalHubPage() {
  return <LegalHub />;
}
