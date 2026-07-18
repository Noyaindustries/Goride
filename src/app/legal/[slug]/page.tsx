import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalDocumentView } from "@/components/legal/LegalDocumentView";
import {
  getLegalDocumentBySlug,
  LEGAL_DOCUMENT_SLUGS,
} from "@/lib/legal/content";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return LEGAL_DOCUMENT_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const doc = await getLegalDocumentBySlug(slug);
  if (!doc) return { title: "Document introuvable" };
  return {
    title: doc.title,
    description: doc.description,
  };
}

export default async function LegalDocumentPage({ params }: PageProps) {
  const { slug } = await params;
  const doc = await getLegalDocumentBySlug(slug);
  if (!doc) notFound();
  return <LegalDocumentView document={doc} />;
}
