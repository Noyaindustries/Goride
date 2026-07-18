import Link from "next/link";
import {
  FEATURED_SERVICE_SLUGS,
  SERVICE_OFFERINGS,
  chauffeurService,
  coreServices,
  exclusiveFeatures,
  getServiceBySlug,
  getServiceHref,
  getServiceBookingHref,
  premiumFleet,
  processSteps,
  tailorMade,
  whyGoRide,
  type ServiceBlock,
} from "@/lib/public/services-content";
import { MARKETING_LIGHT_CLASS } from "@/lib/marketing-theme";

type Props = {
  supportPhone: string;
  supportTel: string;
};

function ServiceCard({ service, href }: { service: ServiceBlock; href?: string }) {
  const inner = (
    <>
      <div className="site-service-icon">
        <i className={`fas ${service.icon}`} aria-hidden />
      </div>
      <h3>{service.title}</h3>
      <p>{service.desc}</p>
      <ul>
        {service.highlights.map((item) => (
          <li key={item}>
            <i className="fas fa-check" aria-hidden />
            {item}
          </li>
        ))}
      </ul>
      {href ? (
        <span className="site-service-hub-link">
          Voir le détail <i className="fas fa-arrow-right" aria-hidden />
        </span>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className="site-service-card site-service-card--link">
        {inner}
      </Link>
    );
  }

  return <article className="site-service-card">{inner}</article>;
}

function FeaturedServiceHubCard({ slug }: { slug: (typeof FEATURED_SERVICE_SLUGS)[number] }) {
  const service = getServiceBySlug(slug);
  if (!service) return null;

  return (
    <Link href={getServiceHref(slug)} className="site-service-hub-card site-service-hub-card--featured">
      <span className="site-service-icon">
        <i className={`fas ${service.icon}`} aria-hidden />
      </span>
      <h3>{service.title}</h3>
      <p className="site-service-hub-tagline">{service.tagline}</p>
      <ul className="site-service-hub-sublist">
        {service.subFeatures.slice(0, 3).map((f) => (
          <li key={f.title}>
            <i className={`fas ${f.icon}`} aria-hidden />
            {f.title}
          </li>
        ))}
      </ul>
      <span className="site-service-hub-link">
        {service.subFeatures.length} fonctionnalités · Découvrir
        <i className="fas fa-arrow-right" aria-hidden />
      </span>
    </Link>
  );
}

function ExclusiveCard({ service, href }: { service: ServiceBlock; href: string }) {
  return (
    <Link href={href} className="site-exclusive-card site-exclusive-card--link">
      <div className="site-service-icon">
        <i className={`fas ${service.icon}`} aria-hidden />
      </div>
      <h3>{service.title}</h3>
      <p>{service.desc}</p>
      <ul>
        {service.highlights.map((item) => (
          <li key={item}>
            <i className="fas fa-check" aria-hidden />
            {item}
          </li>
        ))}
      </ul>
      <span className="site-service-hub-link">
        En savoir plus <i className="fas fa-arrow-right" aria-hidden />
      </span>
    </Link>
  );
}

function ServiceDetail({ service, href }: { service: ServiceBlock; href: string }) {
  const offering = SERVICE_OFFERINGS.find((s) => s.title === service.title);

  return (
    <article className="site-service-detail">
      <div className="site-service-icon site-service-icon--lg">
        <i className={`fas ${service.icon}`} aria-hidden />
      </div>
      <div>
        <h3 className="site-service-detail-title">{service.title}</h3>
        <p className="site-page-sub">{service.desc}</p>
        <ul className="site-page-checklist">
          {service.highlights.map((item) => (
            <li key={item}>
              <i className="fas fa-check" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
        {offering && offering.subFeatures.length > 0 ? (
          <div className="site-service-detail-sub">
            <p className="site-page-label">Sous-fonctionnalités</p>
            <ul className="site-service-detail-subgrid">
              {offering.subFeatures.map((f) => (
                <li key={f.title}>
                  <i className={`fas ${f.icon}`} aria-hidden />
                  <span>
                    <strong>{f.title}</strong>
                    <small>{f.desc}</small>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <Link href={href} className="site-page-btn-primary site-service-detail-cta">
          Découvrir ce service
        </Link>
      </div>
    </article>
  );
}

export function ServicesPageView({ supportPhone, supportTel }: Props) {
  return (
    <div className={`site-page ${MARKETING_LIGHT_CLASS}`}>
      <section className="site-page-hero">
        <div className="site-page-shell">
          <p className="site-page-label">Nos services</p>
          <h1 className="site-page-title">
            Une gamme complète pour votre <em>mobilité en Côte d&apos;Ivoire</em>
          </h1>
          <p className="site-page-lead">
            GoRide vous propose des services premium : location haut de gamme, chauffeur professionnel,
            réservation par téléphone et solutions sur mesure pour particuliers, entreprises et partenaires.
          </p>
          <div className="site-page-hero-actions">
            <Link href="/vehicules" className="site-page-btn-primary">
              Voir le catalogue
            </Link>
            <a href={supportTel} className="site-page-btn-ghost">
              <i className="fas fa-phone" aria-hidden /> {supportPhone}
            </a>
          </div>
        </div>
      </section>

      <section className="site-page-section site-page-section--alt">
        <div className="site-page-shell">
          <div className="site-page-section-head site-page-section-head--center">
            <p className="site-page-label">Offres phares</p>
            <h2 className="site-page-heading">Services avec sous-fonctionnalités détaillées</h2>
            <p className="site-page-sub">
              Chaque prestation dispose d&apos;une page dédiée : tarifs, options et parcours de réservation.
            </p>
          </div>
          <div className="site-services-hub-grid">
            {FEATURED_SERVICE_SLUGS.map((slug) => (
              <FeaturedServiceHubCard key={slug} slug={slug} />
            ))}
          </div>
        </div>
      </section>

      <section className="site-page-section">
        <div className="site-page-shell">
          <div className="site-page-section-head site-page-section-head--center">
            <p className="site-page-label">Exclusivités GoRide</p>
            <h2 className="site-page-heading">Fonctionnalités qui font la différence</h2>
            <p className="site-page-sub">
              Au-delà de la réservation en ligne, nous restons accessibles et flexibles pour tous les profils de clients.
            </p>
          </div>
          <div className="site-exclusive-grid">
            <ExclusiveCard
              service={exclusiveFeatures[0]}
              href={getServiceHref("reservation-telephone")}
            />
            <ExclusiveCard service={exclusiveFeatures[1]} href={getServiceHref("location-horaire")} />
          </div>
          <p className="site-exclusive-phone">
            Centre d&apos;appels 24/7 :{" "}
            <a href={supportTel} className="site-exclusive-phone-link">
              {supportPhone}
            </a>
          </p>
        </div>
      </section>

      <section className="site-page-section site-page-section--alt">
        <div className="site-page-shell">
          <ServiceDetail service={premiumFleet} href={getServiceHref("flotte-premium")} />
        </div>
      </section>

      <section className="site-page-section">
        <div className="site-page-shell">
          <ServiceDetail service={chauffeurService} href={getServiceHref("chauffeur-premium")} />
        </div>
      </section>

      <section className="site-page-section site-page-section--alt">
        <div className="site-page-shell">
          <ServiceDetail service={tailorMade} href={getServiceHref("services-sur-mesure")} />
        </div>
      </section>

      <section className="site-page-section">
        <div className="site-page-shell">
          <div className="site-page-section-head">
            <p className="site-page-label">Catalogue & digital</p>
            <h2 className="site-page-heading">Tous nos services</h2>
            <p className="site-page-sub">
              De la location express à la gestion de flotte, chaque prestation est pensée pour simplifier vos déplacements.
            </p>
          </div>
          <div className="site-services-grid">
            {coreServices.map((service) => {
              const slug = SERVICE_OFFERINGS.find((s) => s.title === service.title)?.slug;
              return (
                <ServiceCard
                  key={service.title}
                  service={service}
                  href={slug ? getServiceHref(slug) : undefined}
                />
              );
            })}
          </div>
        </div>
      </section>

      <section className="site-page-section">
        <div className="site-page-shell">
          <div className="site-page-split">
            <div>
              <p className="site-page-label">Particuliers & entreprises</p>
              <h2 className="site-page-heading">Des offres pour chaque profil</h2>
              <p className="site-page-sub">
                Sociétés, expatriés, diplomates, touristes, vacanciers ou diaspora : un accompagnement dédié pour tous vos
                déplacements en Côte d&apos;Ivoire.
              </p>
              <ul className="site-page-checklist">
                <li>
                  <i className="fas fa-check" aria-hidden /> Comptes multi-utilisateurs
                </li>
                <li>
                  <i className="fas fa-check" aria-hidden /> Facturation mensuelle consolidée
                </li>
                <li>
                  <i className="fas fa-check" aria-hidden /> Priorité sur les véhicules premium
                </li>
                <li>
                  <i className="fas fa-check" aria-hidden /> Interlocuteur dédié B2B
                </li>
              </ul>
              <div className="site-page-hero-actions" style={{ marginTop: "1.25rem" }}>
                <Link href={getServiceHref("solutions-entreprises")} className="site-page-btn-primary">
                  Offre entreprises
                </Link>
              </div>
            </div>
            <div className="site-page-stat-panel">
              <div className="site-page-stat">
                <span className="site-page-stat-value">30%</span>
                <span className="site-page-stat-label">d&apos;économies moyennes constatées par nos clients B2B</span>
              </div>
              <div className="site-page-stat">
                <span className="site-page-stat-value">24/7</span>
                <span className="site-page-stat-label">Assistance sur l&apos;ensemble du réseau</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="site-page-section site-page-section--alt">
        <div className="site-page-shell">
          <div className="site-page-split">
            <div>
              <p className="site-page-label">Partenariat</p>
              <h2 className="site-page-heading">Confiez vos véhicules à GoRide</h2>
              <p className="site-page-sub">
                Propriétaires et agences : intégrez votre flotte à notre plateforme et monétisez vos véhicules avec une
                visibilité nationale.
              </p>
              <ul className="site-page-checklist">
                <li>
                  <i className="fas fa-check" aria-hidden /> Revenus récurrents sur vos actifs
                </li>
                <li>
                  <i className="fas fa-check" aria-hidden /> Gestion des réservations et paiements
                </li>
                <li>
                  <i className="fas fa-check" aria-hidden /> Standards qualité GoRide
                </li>
              </ul>
              <div className="site-page-hero-actions" style={{ marginTop: "1.25rem" }}>
                <Link href="/support" className="site-page-btn-primary">
                  Devenir partenaire
                </Link>
                <Link href="/a-propos" className="site-page-btn-ghost">
                  En savoir plus
                </Link>
              </div>
            </div>
            <div className="site-partner-panel">
              <i className="fas fa-handshake" aria-hidden />
              <p>Rejoignez un réseau en croissance à Abidjan et dans les principales villes ivoiriennes.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="site-page-section">
        <div className="site-page-shell">
          <div className="site-page-section-head site-page-section-head--center">
            <p className="site-page-label">Nos engagements</p>
            <h2 className="site-page-heading">Pourquoi choisir GoRide ?</h2>
          </div>
          <div className="site-why-grid">
            {whyGoRide.map((item) => (
              <article key={item.title} className="site-why-card">
                <div className="site-service-icon">
                  <i className={`fas ${item.icon}`} aria-hidden />
                </div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="site-page-section site-page-section--alt">
        <div className="site-page-shell">
          <div className="site-page-section-head site-page-section-head--center">
            <p className="site-page-label">Processus</p>
            <h2 className="site-page-heading">Comment démarrer en trois étapes</h2>
          </div>
          <div className="site-steps-row">
            {processSteps.map((item) => (
              <article key={item.step} className="site-step-card">
                <span className="site-step-num">{item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="site-page-cta">
        <div className="site-page-shell site-page-cta-inner">
          <h2>Prêt à réserver votre prochain véhicule ?</h2>
          <p>Parcourez notre catalogue ou appelez notre centre d&apos;appels — disponible 24h/24.</p>
          <div className="site-page-hero-actions site-page-hero-actions--center">
            <Link href={getServiceBookingHref("location-horaire")} className="site-page-btn-primary">
              Lancer une recherche
            </Link>
            <a href={supportTel} className="site-page-btn-ghost">
              {supportPhone}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
