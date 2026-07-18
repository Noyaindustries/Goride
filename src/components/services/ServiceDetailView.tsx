import Link from "next/link";
import { MARKETING_LIGHT_CLASS } from "@/lib/marketing-theme";
import {
  getServiceBySlug,
  getServiceHref,
  resolveServiceCtaHref,
  type ServiceOffering,
} from "@/lib/public/services-content";
import { ServiceSubFeaturesGrid } from "./ServiceSubFeaturesGrid";

type Props = {
  service: ServiceOffering;
  supportPhone: string;
  supportTel: string;
};

export function ServiceDetailView({ service, supportPhone, supportTel }: Props) {
  const related =
    service.relatedSlugs
      ?.map((slug) => getServiceBySlug(slug))
      .filter((s): s is ServiceOffering => Boolean(s)) ?? [];

  const primaryCta =
    service.slug === "reservation-telephone" ? (
      <a href={supportTel} className="site-page-btn-primary">
        <i className="fas fa-phone" aria-hidden /> {service.cta.label}
      </a>
    ) : (
      <Link href={resolveServiceCtaHref(service.cta.href, service.slug)} className="site-page-btn-primary">
        {service.cta.label}
      </Link>
    );

  return (
    <div className={`site-page ${MARKETING_LIGHT_CLASS}`}>
      <section className="site-page-hero site-page-hero--compact">
        <div className="site-page-shell">
          <nav className="site-breadcrumb" aria-label="Fil d'Ariane">
            <Link href="/">Accueil</Link>
            <span aria-hidden>/</span>
            <Link href="/nos-services">Nos services</Link>
            <span aria-hidden>/</span>
            <span>{service.title}</span>
          </nav>
          <p className="site-page-label">{service.tagline}</p>
          <h1 className="site-page-title">{service.title}</h1>
          <p className="site-page-lead">{service.desc}</p>
          {service.audience ? (
            <p className="site-page-audience">
              <i className="fas fa-users" aria-hidden /> {service.audience}
            </p>
          ) : null}
          <div className="site-page-hero-actions">
            {primaryCta}
            {service.secondaryCta ? (
              <Link
                href={resolveServiceCtaHref(service.secondaryCta.href, service.slug)}
                className="site-page-btn-ghost"
              >
                {service.secondaryCta.label}
              </Link>
            ) : (
              <a href={supportTel} className="site-page-btn-ghost">
                <i className="fas fa-phone" aria-hidden /> {supportPhone}
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="site-page-section">
        <div className="site-page-shell">
          <ServiceSubFeaturesGrid items={service.subFeatures} />
        </div>
      </section>

      <section className="site-page-section site-page-section--alt">
        <div className="site-page-shell">
          <div className="site-service-detail">
            <div className="site-service-icon site-service-icon--lg">
              <i className={`fas ${service.icon}`} aria-hidden />
            </div>
            <div>
              <h2 className="site-service-detail-title">Points clés</h2>
              <ul className="site-page-checklist">
                {service.highlights.map((item) => (
                  <li key={item}>
                    <i className="fas fa-check" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 ? (
        <section className="site-page-section">
          <div className="site-page-shell">
            <div className="site-page-section-head">
              <p className="site-page-label">À découvrir aussi</p>
              <h2 className="site-page-heading">Services associés</h2>
            </div>
            <div className="site-services-hub-grid">
              {related.map((rel) => (
                <Link key={rel.slug} href={getServiceHref(rel.slug)} className="site-service-hub-card">
                  <span className="site-service-icon">
                    <i className={`fas ${rel.icon}`} aria-hidden />
                  </span>
                  <h3>{rel.title}</h3>
                  <p>{rel.tagline}</p>
                  <span className="site-service-hub-link">
                    En savoir plus <i className="fas fa-arrow-right" aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="site-page-cta">
        <div className="site-page-shell site-page-cta-inner">
          <h2>Besoin d&apos;un conseiller ?</h2>
          <p>Notre équipe vous aide à choisir la formule adaptée à votre trajet.</p>
          <div className="site-page-hero-actions site-page-hero-actions--center">
            {primaryCta}
            <Link href="/nos-services" className="site-page-btn-ghost">
              Tous nos services
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
