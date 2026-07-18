"use client";

import Image from "next/image";
import Link from "next/link";
import { AppLogo } from "@/components/brand/AppLogo";
import { useBranding } from "@/components/providers/BrandingProvider";
import { footerPhoneTelHref } from "@/lib/public/footer";
import { ScrollReveal } from "./ScrollReveal";
import { SectionHeader } from "./SectionHeader";

const steps = [
  {
    num: "01",
    icon: "fa-search",
    title: "Définissez votre besoin",
    desc: "Indiquez la ville, les dates et la catégorie souhaitée pour afficher les véhicules réellement disponibles.",
  },
  {
    num: "02",
    icon: "fa-calendar-check",
    title: "Confirmez la réservation",
    desc: "Vérifiez le tarif horaire, ajoutez vos instructions de prise en charge et validez en ligne.",
  },
  {
    num: "03",
    icon: "fa-file-signature",
    title: "Signez le contrat",
    desc: "Recevez votre confirmation et les conditions de location directement dans votre espace client.",
  },
  {
    num: "04",
    icon: "fa-key",
    title: "Récupérez le véhicule",
    desc: "Présentez-vous à l'agence à l'heure convenue. Notre équipe reste joignable tout au long de la location.",
  },
];

export function HowItWorksSection({ onExploreFleet }: { onExploreFleet?: () => void }) {
  return (
    <section id="how" className="section-block">
      <div className="section-shell">
        <SectionHeader
          label="Comment ça marche"
          title="Un parcours clair en quatre étapes"
          align="center"
        >
          {onExploreFleet ? (
            <button type="button" className="btn-xl-ghost btn-section" onClick={onExploreFleet}>
              Démarrer une recherche
            </button>
          ) : null}
        </SectionHeader>
        <div className="steps">
          {steps.map((step, i) => (
            <ScrollReveal key={step.num} className="step" delay={i * 0.1}>
              <div className="step-num">{step.num}</div>
              <div className="step-icon">
                <i className={`fas ${step.icon}`} />
              </div>
              <h3 className="step-title">{step.title}</h3>
              <p className="step-desc">{step.desc}</p>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

type Feature = {
  key: string;
  icon: string;
  title: string;
  short: string;
  long: string;
};

type FeaturesSectionProps = {
  features: Feature[];
  activeIndex: number;
  onSelect: (index: number) => void;
  visIcons: Record<string, string>;
};

export function FeaturesSection({
  features,
  activeIndex,
  onSelect,
  visIcons,
}: FeaturesSectionProps) {
  const feat = features[activeIndex];

  return (
    <section id="features" className="section-block section-block--alt">
      <div className="section-shell">
        <div className="features-grid">
          <ScrollReveal className="feat-list">
            <SectionHeader
              label="Nos engagements"
              title="Un service pensé pour la location professionnelle"
            />
            <div className="feat-items">
              {features.map((f, i) => (
                <button
                  key={f.key}
                  type="button"
                  className={`feat-item${activeIndex === i ? " active" : ""}`}
                  onClick={() => onSelect(i)}
                >
                  <div className="feat-icon">
                    <i className={`fas ${f.icon}`} />
                  </div>
                  <div>
                    <div className="feat-title">{f.title}</div>
                    <p className="feat-desc">{f.short}</p>
                  </div>
                </button>
              ))}
            </div>
          </ScrollReveal>
          <ScrollReveal className="feat-visual" delay={0.15}>
            <div className="feat-visual-glow" aria-hidden />
            <i className={`fas ${visIcons[feat.key] || "fa-star"}`} />
            <div className="feat-visual-title">{feat.title}</div>
            <p className="feat-visual-sub">{feat.long}</p>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}

const reviews = [
  {
    initials: "KY",
    name: "Kouadio Yao",
    loc: "Abidjan, Côte d'Ivoire",
    stars: 5,
    text: "Service irréprochable et véhicules impeccables. J'ai récupéré ma voiture à Cocody en moins de 2 minutes grâce au check-in digital. GoRide est la référence à Abidjan.",
  },
  {
    initials: "AK",
    name: "Awa Koné",
    loc: "Bouaké, Côte d'Ivoire",
    stars: 5,
    text: "Réservation très simple, équipe professionnelle et flotte premium parfaitement entretenue. Je recommande GoRide à tous mes collaborateurs.",
  },
  {
    initials: "SZ",
    name: "Serge Zézé",
    loc: "Yamoussoukro, Côte d'Ivoire",
    stars: 4,
    text: "Un service client réactif et des véhicules haut de gamme. Mon déplacement à Yamoussoukro s'est déroulé sans accroc grâce à GoRide.",
  },
];

export function ReviewsSection() {
  return (
    <section id="reviews" className="section-block section-block--alt">
      <div className="section-shell">
        <SectionHeader
          label="Avis clients"
          title="Ils nous font confiance"
          align="center"
        >
          <div className="reviews-score" aria-label="Note moyenne 4,8 sur 5">
            <span className="reviews-score-value">4,8</span>
            <span className="reviews-score-stars">
              <i className="fas fa-star" />
              <i className="fas fa-star" />
              <i className="fas fa-star" />
              <i className="fas fa-star" />
              <i className="fas fa-star-half-alt" />
            </span>
          </div>
        </SectionHeader>
        <div className="reviews-grid">
          {reviews.map((r, i) => (
            <ScrollReveal key={r.initials} className="review-card" delay={i * 0.1}>
              <div className="review-quote" aria-hidden>
                &ldquo;
              </div>
              <div className="review-stars">
                {Array.from({ length: r.stars }).map((_, j) => (
                  <i key={j} className="fas fa-star" />
                ))}
                {r.stars === 4 ? <i className="fas fa-star-half-alt" /> : null}
              </div>
              <p className="review-text">{r.text}</p>
              <div className="review-author">
                <div className="avatar">{r.initials}</div>
                <div>
                  <div className="author-name">{r.name}</div>
                  <div className="author-loc">{r.loc}</div>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AppDownloadSection({ catalogHref = "/vehicules" }: { catalogHref?: string }) {
  return (
    <section id="app" className="section-block">
      <div className="section-shell app-layout">
        <ScrollReveal className="app-copy">
          <SectionHeader
            label="Application mobile"
            title="Votre voiture dans votre poche"
          />
          <div className="store-btns">
            <a className="store-btn" href={catalogHref} title="Catalogue web GoRide">
              <i className="fab fa-apple" />
              <div className="store-info">
                <span>Bientôt sur</span>
                <span>App Store</span>
              </div>
            </a>
            <a className="store-btn" href={catalogHref} title="Catalogue web GoRide">
              <i className="fab fa-google-play" />
              <div className="store-info">
                <span>Bientôt sur</span>
                <span>Google Play</span>
              </div>
            </a>
          </div>
        </ScrollReveal>
        <ScrollReveal className="app-screens" delay={0.2}>
          <div className="phone-frame">
            <div className="phone-screen">
              <div className="phone-bar bar-accent phone-bar--spaced" />
              <div className="phone-vehicle-preview">
                <Image
                  src="/vehicles/tesla-model-3.jpg"
                  alt="Tesla Model 3"
                  fill
                  unoptimized
                  className="phone-vehicle-img"
                  sizes="160px"
                />
              </div>
              <div className="phone-bar bar-muted" />
              <div className="phone-bar bar-muted2 phone-bar--mt" />
              <div className="phone-bar bar-muted phone-bar--short phone-bar--mt" />
              <div className="phone-cta">
                <span className="phone-cta-label">RÉSERVER</span>
              </div>
            </div>
          </div>
          <div className="phone-frame">
            <div className="phone-screen">
              <div className="phone-map-header">
                <div className="phone-map-icon">
                  <i className="fas fa-map-marker-alt" />
                </div>
                <div className="phone-bar bar-muted phone-bar--flex" />
              </div>
              <div className="phone-vehicle-preview phone-vehicle-preview--map">
                <Image
                  src="/vehicles/suv.jpg"
                  alt="Carte agence"
                  fill
                  unoptimized
                  className="phone-vehicle-img"
                  sizes="160px"
                />
                <div className="phone-map-pin">
                  <i className="fas fa-location-dot" />
                </div>
              </div>
              <div className="phone-bar bar-muted phone-bar--mt" />
              <div className="phone-bar bar-muted2 phone-bar--short phone-bar--mt" />
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

export function FinalCtaSection({
  onSearch,
  catalogHref = "/vehicules",
}: {
  onSearch: () => void;
  catalogHref?: string;
}) {
  return (
    <section className="final-cta section-block">
      <div className="section-shell final-cta-inner">
        <div className="final-cta-copy">
          <p className="section-label">Prêt à partir ?</p>
          <h2 className="section-title">Réservez votre véhicule en quelques minutes</h2>
        </div>
        <div className="final-cta-actions">
          <button type="button" className="btn-xl" onClick={onSearch}>
            <i className="fas fa-search" aria-hidden />
            Lancer une recherche
          </button>
          <Link href={catalogHref} className="btn-xl-ghost final-cta-link">
            Voir le catalogue
          </Link>
        </div>
      </div>
    </section>
  );
}

const FAQ_ITEMS: { q: string; a: string }[] = [
  {
    q: "Quels documents sont nécessaires pour louer un véhicule ?",
    a: "Un permis de conduire valide (au moins 1 an), une pièce d'identité (CNI ou passeport) et un moyen de paiement au nom du conducteur principal.",
  },
  {
    q: "Puis-je modifier ou annuler ma réservation ?",
    a: "Oui, vous pouvez modifier ou annuler gratuitement votre réservation jusqu'à 24 h avant l'heure de prise en charge depuis votre espace client.",
  },
  {
    q: "Quels moyens de paiement acceptez-vous ?",
    a: "Nous acceptons les cartes Visa, Mastercard, le paiement Stripe sécurisé, Mobile Money (Orange, Moov, MTN) ainsi que le virement bancaire pour les entreprises.",
  },
  {
    q: "Où puis-je récupérer mon véhicule ?",
    a: "GoRide dispose d'agences à Abidjan (Cocody, Plateau, Marcory), Bouaké, Yamoussoukro, San-Pédro et Korhogo. Vous pouvez choisir le point de prise en charge lors de la réservation.",
  },
  {
    q: "Le carburant est-il inclus ?",
    a: "Un forfait carburant est inclus dans le tarif horaire. Le véhicule vous est remis avec un niveau indiqué au contrat ; vous devez le restituer au même niveau, sinon un complément est facturé au retour.",
  },
  {
    q: "L'assurance est-elle comprise ?",
    a: "Tous nos véhicules sont assurés tous risques. Vous pouvez souscrire à des protections complémentaires (rachat de franchise, conducteur additionnel) pendant la réservation.",
  },
];

export function FaqSection() {
  return (
    <section id="faq" className="section-block section-block--alt">
      <div className="section-shell">
        <SectionHeader
          label="Questions fréquentes"
          title="Tout savoir avant de réserver"
          align="center"
        />
        <div className="faq-list">
          {FAQ_ITEMS.map((item, i) => (
            <details className="faq-item" key={item.q} open={i === 0}>
              <summary>
                <span className="faq-q">{item.q}</span>
                <span className="faq-icon" aria-hidden>
                  <i className="fas fa-plus" />
                </span>
              </summary>
              <p className="faq-a">{item.a}</p>
            </details>
          ))}
        </div>
        <p className="faq-cta">
          Vous ne trouvez pas votre réponse ?{" "}
          <Link href="/support" className="link-gold">
            Contacter le support
          </Link>
        </p>
      </div>
    </section>
  );
}

export function LandingFooter({ onContact }: { onContact?: () => void }) {
  const { appName, footer } = useBranding();
  const socialLinks = [
    { key: "instagram", icon: "instagram", href: footer.social.instagram },
    { key: "facebook-f", icon: "facebook-f", href: footer.social.facebook },
    { key: "linkedin-in", icon: "linkedin-in", href: footer.social.linkedin },
    { key: "youtube", icon: "youtube", href: footer.social.youtube },
  ].filter((item): item is { key: string; icon: string; href: string } => Boolean(item.href));

  return (
    <footer className="landing-footer">
      <div className="section-shell">
        <div className="footer-grid">
          <div className="footer-brand">
            <AppLogo href="/" />
            <p>{footer.tagline}</p>
            <div className="footer-contact">
              <p>
                <i className="fas fa-location-dot" aria-hidden />
                {footer.address}
              </p>
              <p>
                <i className="fas fa-phone" aria-hidden />
                <a href={footerPhoneTelHref(footer.phone)}>{footer.phone}</a>
              </p>
              <p>
                <i className="fas fa-envelope" aria-hidden />
                <a href={`mailto:${footer.email}`}>{footer.email}</a>
              </p>
            </div>
          </div>
          <div className="footer-col">
            <h4>Liens rapides</h4>
            <ul>
              <li>
                <a href="#fleet">Notre flotte</a>
              </li>
              <li>
                <a href="#fleet">Notre flotte</a>
              </li>
              <li>
                <a href="#how">Comment ça marche</a>
              </li>
              <li>
                <a href="/vehicules">Catalogue véhicules</a>
              </li>
              <li>
                <button type="button" className="footer-link-btn" onClick={onContact}>
                  Offres entreprises
                </button>
              </li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Société</h4>
            <ul>
              <li>
                <Link href="/a-propos">À propos de {appName}</Link>
              </li>
              <li>
                <Link href="/nos-services">Nos services</Link>
              </li>
              <li>
                <a href="#reviews">Témoignages</a>
              </li>
              <li>
                <a href="#faq">Questions fréquentes</a>
              </li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Support</h4>
            <ul>
              <li>
                <Link href="/support">Centre d&apos;aide</Link>
              </li>
              <li>
                <Link href="/support">Assistance 24/7</Link>
              </li>
              <li>
                <Link href="/compte/confidentialite">Préférences données</Link>
              </li>
              <li>
                <Link href="/legal">Documents juridiques</Link>
              </li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Juridique</h4>
            <ul>
              <li>
                <Link href="/legal/mentions-legales">Mentions légales</Link>
              </li>
              <li>
                <Link href="/legal/conditions-location">Conditions de location</Link>
              </li>
              <li>
                <Link href="/legal/conditions-utilisation">CGU</Link>
              </li>
              <li>
                <Link href="/legal/politique-confidentialite">Confidentialité</Link>
              </li>
              <li>
                <Link href="/legal/politique-cookies">Cookies</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} {appName}. {footer.copyrightSuffix}
          </p>
          {socialLinks.length > 0 ? (
            <div className="social-links">
              {socialLinks.map((item) => (
                <a
                  key={item.key}
                  className="social-link"
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.key}
                >
                  <i className={`fab fa-${item.icon}`} />
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
