import Link from "next/link";
import {
  getLegalDocumentsByCategory,
  getLegalNavItems,
} from "@/lib/legal/registry";
import { MARKETING_LIGHT_CLASS } from "@/lib/marketing-theme";

export function LegalHub() {
  const mandatory = getLegalDocumentsByCategory("mandatory");
  const recommended = getLegalDocumentsByCategory("recommended");

  return (
    <div className={`site-page ${MARKETING_LIGHT_CLASS}`}>
      <section className="site-page-hero">
        <div className="site-page-shell">
          <p className="site-page-label">Conformité</p>
          <h1 className="site-page-title">
            Documents <em>juridiques</em>
          </h1>
          <p className="site-page-lead">
            Transparence sur nos obligations, vos droits et les conditions de location via GoRide en
            Côte d&apos;Ivoire (droit ivoirien et actes OHADA le cas échéant). Consultez aussi les
            informations affichées sur chaque devis : prix TTC, caution, assurance et modalités de
            retour.
          </p>
        </div>
      </section>

      <section className="site-page-section">
        <div className="site-page-shell">
          <div className="site-page-section-head">
            <p className="site-page-label">Obligatoires</p>
            <h2 className="site-page-heading">Documents indispensables</h2>
          </div>
          <div className="legal-hub__grid mt-6">
            {mandatory.map((d) => (
              <Link key={d.slug} href={`/legal/${d.slug}`} className="legal-hub__card">
                <span className="legal-hub__badge">Obligatoire</span>
                <h3>{d.title}</h3>
                <p>{d.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="site-page-section site-page-section--alt">
        <div className="site-page-shell">
          <div className="site-page-section-head">
            <p className="site-page-label">Recommandés</p>
            <h2 className="site-page-heading">Pour limiter les litiges</h2>
          </div>
          <div className="legal-hub__grid mt-6">
            {recommended.map((d) => (
              <Link key={d.slug} href={`/legal/${d.slug}`} className="legal-hub__card">
                <span className="legal-hub__badge">Recommandé</span>
                <h3>{d.title}</h3>
                <p>{d.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="site-page-section">
        <div className="site-page-shell">
          <div className="gr-card gr-card--pad">
            <h2 className="site-page-heading text-lg">Sur le parcours de réservation</h2>
            <ul className="mt-3 list-inside list-disc space-y-2 text-sm text-zinc-600">
              <li>Acceptation obligatoire des CGL avant paiement de l&apos;acompte</li>
              <li>Vérification du permis et de la pièce d&apos;identité</li>
              <li>État des lieux et signature électronique au check-in digital</li>
              <li>Paiement sécurisé via prestataires certifiés (Stripe)</li>
            </ul>
            <p className="mt-4 text-sm text-zinc-500">
              {getLegalNavItems().length} documents · Gestion des cookies via la bannière en bas de
              page
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
