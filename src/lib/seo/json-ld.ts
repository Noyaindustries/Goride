import type { ServiceOffering } from "@/lib/public/services-content";
import { DEFAULT_APP_NAME } from "@/lib/public/brand";
import { absoluteUrl, SITE_DESCRIPTION } from "@/lib/seo/site";

export type JsonLdNode = Record<string, unknown>;

export function withJsonLdGraph(nodes: JsonLdNode[]): JsonLdNode {
  return {
    "@context": "https://schema.org",
    "@graph": nodes,
  };
}

export function organizationNode(input?: { phone?: string; email?: string }): JsonLdNode {
  return {
    "@type": "AutoRental",
    "@id": `${absoluteUrl("/")}#organization`,
    name: DEFAULT_APP_NAME,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/goride-icon.svg"),
    image: absoluteUrl("/vehicles/suv.jpg"),
    description: SITE_DESCRIPTION,
    telephone: input?.phone,
    email: input?.email,
    priceRange: "XOF",
    areaServed: [
      {
        "@type": "Country",
        name: "Côte d'Ivoire",
      },
      {
        "@type": "City",
        name: "Abidjan",
      },
    ],
  };
}

export function websiteNode(): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": `${absoluteUrl("/")}#website`,
    name: DEFAULT_APP_NAME,
    url: absoluteUrl("/"),
    description: SITE_DESCRIPTION,
    inLanguage: "fr",
    publisher: {
      "@id": `${absoluteUrl("/")}#organization`,
    },
  };
}

export function breadcrumbNode(items: { name: string; path: string }[]): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function serviceNode(service: ServiceOffering): JsonLdNode {
  return {
    "@type": "Service",
    name: service.title,
    serviceType: service.title,
    description: service.desc,
    audience: service.audience,
    areaServed: {
      "@type": "Country",
      name: "Côte d'Ivoire",
    },
    provider: {
      "@id": `${absoluteUrl("/")}#organization`,
    },
    url: absoluteUrl(`/nos-services/${service.slug}`),
    offers: {
      "@type": "Offer",
      availability: "https://schema.org/InStock",
      priceCurrency: "XOF",
      url: absoluteUrl(service.cta.href),
    },
  };
}

export function vehicleProductNode(input: {
  id: string;
  name: string;
  description: string;
  image: string;
  price: number;
  currency: string;
  brand: string;
  model: string;
  category: string;
  url: string;
  available: boolean;
}): JsonLdNode {
  return {
    "@type": "Product",
    "@id": `${absoluteUrl(input.url)}#vehicle`,
    name: input.name,
    description: input.description,
    image: absoluteUrl(input.image),
    brand: {
      "@type": "Brand",
      name: input.brand,
    },
    model: input.model,
    category: input.category,
    sku: input.id,
    offers: {
      "@type": "Offer",
      url: absoluteUrl(input.url),
      price: input.price,
      priceCurrency: input.currency,
      availability: input.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: {
        "@id": `${absoluteUrl("/")}#organization`,
      },
    },
  };
}
