import type { JsonLdNode } from "@/lib/seo/json-ld";

type JsonLdProps = {
  data: JsonLdNode;
};

export function JsonLd({ data }: JsonLdProps) {
  const html = JSON.stringify(data).replace(/</g, "\\u003c");

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
