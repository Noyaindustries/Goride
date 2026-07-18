import Link from "next/link";
import type { LegalDocument } from "@/lib/legal/types";
import { getLegalNavItems } from "@/lib/legal/registry";
import { MARKETING_LIGHT_CLASS } from "@/lib/marketing-theme";

type LegalDocumentViewProps = {
  document: LegalDocument;
};

export function LegalDocumentView({ document: doc }: LegalDocumentViewProps) {
  const nav = getLegalNavItems();

  return (
    <div className={`site-page legal-doc ${MARKETING_LIGHT_CLASS}`}>
      <section className="site-page-hero">
        <div className="site-page-shell">
          <p className="site-page-label">Informations légales</p>
          <h1 className="site-page-title">{doc.title}</h1>
          <p className="site-page-lead">{doc.description}</p>
          <div className="legal-doc-meta">
            <span>Dernière mise à jour : {doc.lastUpdated}</span>
            {doc.version ? <span>Version : {doc.version}</span> : null}
            <span>
              {doc.category === "mandatory" ? "Document obligatoire" : "Document recommandé"}
            </span>
          </div>
          <p className="mt-4 text-sm text-amber-800/90">
            <i className="fas fa-circle-info mr-1" aria-hidden />
            Textes types à valider par votre conseil juridique avant mise en production définitive.
          </p>
        </div>
      </section>

      <section className="site-page-section">
        <div className="site-page-shell legal-doc-layout">
          <aside className="legal-doc-nav" aria-label="Navigation juridique">
            <h2>Ce document</h2>
            <ul>
              {doc.sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>{s.title}</a>
                </li>
              ))}
            </ul>
            <h2 className="mt-6">Autres pages</h2>
            <ul>
              <li>
                <Link href="/legal">Tous les documents</Link>
              </li>
              {nav
                .filter((n) => n.slug !== doc.slug)
                .slice(0, 6)
                .map((n) => (
                  <li key={n.slug}>
                    <Link href={`/legal/${n.slug}`}>{n.shortTitle}</Link>
                  </li>
                ))}
            </ul>
          </aside>

          <article className="legal-doc-body">
            {doc.sections.map((section) => (
              <section key={section.id} id={section.id}>
                <h2>{section.title}</h2>
                {section.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </section>
            ))}
          </article>
        </div>
      </section>
    </div>
  );
}
