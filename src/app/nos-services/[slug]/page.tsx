import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ServiceDetailView } from "@/components/services/ServiceDetailView";
import { getSupportPhone, phoneToTelUri } from "@/lib/customer-support/config";
import { getAllServiceSlugs, getServiceBySlug } from "@/lib/public/services-content";
import { breadcrumbNode, serviceNode, withJsonLdGraph } from "@/lib/seo/json-ld";
import { buildSeoMetadata } from "@/lib/seo/site";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getAllServiceSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) return { title: "Service" };
  return buildSeoMetadata({
    title: service.title,
    description: service.desc,
    path: `/nos-services/${service.slug}`,
  });
}

export default async function ServiceDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) notFound();

  const supportPhone = await getSupportPhone();
  return (
    <>
      <JsonLd
        data={withJsonLdGraph([
          serviceNode(service),
          breadcrumbNode([
            { name: "Accueil", path: "/" },
            { name: "Nos services", path: "/nos-services" },
            { name: service.title, path: `/nos-services/${service.slug}` },
          ]),
        ])}
      />
      <ServiceDetailView
        service={service}
        supportPhone={supportPhone}
        supportTel={phoneToTelUri(supportPhone)}
      />
    </>
  );
}
