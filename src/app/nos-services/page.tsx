import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { ServicesPageView } from "@/components/services/ServicesPageView";
import { getSupportPhone, phoneToTelUri } from "@/lib/customer-support/config";
import { SERVICE_OFFERINGS } from "@/lib/public/services-content";
import { buildSeoMetadata } from "@/lib/seo/site";
import { serviceNode, withJsonLdGraph } from "@/lib/seo/json-ld";

export const metadata: Metadata = buildSeoMetadata({
  title: "Services de location de voiture",
  description:
    "Location horaire, chauffeur premium, réservation par téléphone et solutions entreprises : découvrez les services GoRide en Côte d'Ivoire.",
  path: "/nos-services",
});

export default async function NosServicesPage() {
  const supportPhone = await getSupportPhone();
  return (
    <>
      <JsonLd data={withJsonLdGraph(SERVICE_OFFERINGS.map(serviceNode))} />
      <ServicesPageView supportPhone={supportPhone} supportTel={phoneToTelUri(supportPhone)} />
    </>
  );
}
