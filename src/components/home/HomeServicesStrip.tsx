"use client";

import Link from "next/link";
import { ScrollReveal } from "./ScrollReveal";
import {
  FEATURED_SERVICE_SLUGS,
  getServiceBySlug,
  getServiceHref,
  type ServiceOffering,
} from "@/lib/public/services-content";

export function HomeServicesStrip() {
  const services = FEATURED_SERVICE_SLUGS.map((slug) => getServiceBySlug(slug)).filter(
    (s): s is ServiceOffering => Boolean(s),
  );

  return (
    <section className="home-services" aria-labelledby="home-services-title">
      <div className="section-inner">
        <ScrollReveal>
          <div className="home-services-head">
            <p className="section-label">Services premium</p>
            <h2 id="home-services-title" className="section-title">
              Plus qu&apos;une location, une <em>expérience</em>
            </h2>
          </div>
        </ScrollReveal>
        <div className="home-services-grid gr-marketing-cards-grid gr-marketing-cards-grid--tablet-2">
          {services.map((item, index) => (
            <ScrollReveal key={item.slug} delay={index * 0.06}>
              <Link href={getServiceHref(item.slug)} className="home-services-card">
                <span className="home-services-card-glow" aria-hidden />
                <span className="home-services-icon" aria-hidden>
                  <i className={`fas ${item.icon}`} />
                </span>
                <h3>{item.title}</h3>
                <p>{item.tagline}</p>
                <ul className="home-services-sublist">
                  {item.subFeatures.slice(0, 2).map((f) => (
                    <li key={f.title}>{f.title}</li>
                  ))}
                </ul>
                <span className="home-services-link">
                  {item.subFeatures.length} sous-fonctionnalités
                  <i className="fas fa-arrow-right" aria-hidden />
                </span>
              </Link>
            </ScrollReveal>
          ))}
        </div>
        <p className="home-services-all">
          <Link href="/nos-services">Voir tous nos services</Link>
        </p>
      </div>
    </section>
  );
}
