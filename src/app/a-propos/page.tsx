import type { Metadata } from "next";
import Link from "next/link";
import { MARKETING_LIGHT_CLASS } from "@/lib/marketing-theme";
import { buildSeoMetadata } from "@/lib/seo/site";

export const metadata: Metadata = buildSeoMetadata({
  title: "À propos de GoRide",
  description:
    "Découvrez la mission, les valeurs et l'ambition de GoRide : rendre la location de véhicules simple, fiable et premium en Afrique de l'Ouest.",
  path: "/a-propos",
});

const trustSignals = [
  { value: "150+", label: "véhicules vérifiés", detail: "flotte contrôlée et documentée" },
  { value: "12", label: "villes couvertes", detail: "un réseau local en expansion" },
  { value: "4,8/5", label: "note moyenne", detail: "expérience client suivie" },
  { value: "24/7", label: "assistance", detail: "support avant, pendant et après" },
];

const serviceStandards = [
  {
    icon: "fa-shield-halved",
    title: "Confiance opérationnelle",
    desc: "Chaque véhicule est publié avec des informations claires, une disponibilité suivie et un processus de contrôle pensé pour limiter les mauvaises surprises.",
  },
  {
    icon: "fa-gem",
    title: "Expérience premium",
    desc: "Interface soignée, parcours fluide, options lisibles et accompagnement humain : GoRide veut rendre la location aussi simple qu'un service haut de gamme.",
  },
  {
    icon: "fa-route",
    title: "Mobilité locale",
    desc: "Nous adaptons le service aux réalités du terrain : agences, villes, chauffeurs, besoins professionnels et trajets du quotidien.",
  },
  {
    icon: "fa-lock",
    title: "Sécurité digitale",
    desc: "Compte client, sessions, identité, paiement et documents sont structurés pour évoluer vers une expérience mobile et web robuste.",
  },
];

const experienceLayers = [
  "Catalogue intelligent avec disponibilité, catégories et prix transparents.",
  "Tunnel de réservation conçu pour les particuliers, entreprises et services avec chauffeur.",
  "Espace compte pour documents, sécurité, profils et suivi des réservations.",
  "Socle technique prêt pour le web, les API et les applications mobiles natives.",
];

const milestones = [
  {
    year: "2022",
    title: "Naissance du réseau",
    event: "Lancement à Abidjan avec une première flotte sélectionnée pour valider le modèle opérationnel.",
  },
  {
    year: "2023",
    title: "Structuration B2B",
    event: "Ouverture des parcours entreprises, profils clients et premières extensions vers d'autres villes.",
  },
  {
    year: "2024",
    title: "Plateforme digitale",
    event: "Intégration des paiements, suivi de réservation, sécurité de compte et administration avancée.",
  },
  {
    year: "2026",
    title: "Écosystème premium",
    event: "Consolidation du web, des API et des applications mobiles pour une expérience unifiée.",
  },
];

export default function AProposPage() {
  return (
    <div className={`site-page site-about-premium ${MARKETING_LIGHT_CLASS}`}>
      <section className="about-premium-hero">
        <div className="site-page-shell about-premium-hero__grid">
          <div className="about-premium-hero__copy">
            <div className="about-premium-eyebrow">
              <span />
              À propos de GoRide
            </div>
            <h1>
              La mobilité digitale, locale et <strong>ultra-premium</strong>.
            </h1>
            <p>
              GoRide transforme la location de véhicules en une expérience
              simple, sûre et élégante. Nous réunissons catalogue, réservation,
              paiement, assistance et gestion client dans une plateforme pensée
              pour les particuliers, les entreprises et les services avec chauffeur.
            </p>
            <div className="about-premium-hero__actions">
              <Link href="/vehicules" className="about-premium-btn about-premium-btn--primary">
                Réserver maintenant
                <i className="fas fa-arrow-right" aria-hidden />
              </Link>
              <Link href="/nos-services" className="about-premium-btn about-premium-btn--ghost">
                Explorer nos services
              </Link>
            </div>
          </div>

          <div className="about-premium-showcase" aria-label="Aperçu de l'expérience GoRide">
            <div className="about-premium-showcase__glow" />
            <div className="about-premium-showcase__card about-premium-showcase__card--main">
              <div className="about-premium-car">
                <span className="about-premium-car__roof" />
                <span className="about-premium-car__body" />
                <span className="about-premium-car__wheel about-premium-car__wheel--left" />
                <span className="about-premium-car__wheel about-premium-car__wheel--right" />
              </div>
              <div>
                <p>Expérience GoRide</p>
                <h2>Réserver. Rouler. Être accompagné.</h2>
              </div>
            </div>
            <div className="about-premium-showcase__card about-premium-showcase__card--floating">
              <i className="fas fa-star" aria-hidden />
              <span>Service premium vérifié</span>
            </div>
            <div className="about-premium-showcase__panel">
              <span>Disponibilité</span>
              <strong>Temps réel</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="about-premium-proof">
        <div className="site-page-shell about-premium-proof__grid">
          {trustSignals.map((signal) => (
            <article key={signal.label} className="about-premium-stat">
              <strong>{signal.value}</strong>
              <span>{signal.label}</span>
              <p>{signal.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-premium-section about-premium-section--manifesto">
        <div className="site-page-shell about-premium-manifesto">
          <div>
            <p className="site-page-label">Notre vision</p>
            <h2>Créer le standard premium de la mobilité partagée.</h2>
          </div>
          <div className="about-premium-manifesto__text">
            <p>
              Le marché de la mobilité mérite une expérience plus lisible :
              des véhicules mieux présentés, des tarifs plus transparents, des
              réservations mieux suivies et une relation client plus humaine.
            </p>
            <p>
              GoRide construit cette nouvelle référence avec une base web solide,
              des API métiers réutilisables et une trajectoire mobile native qui
              garde la même exigence de qualité.
            </p>
          </div>
        </div>
      </section>

      <section className="about-premium-section about-premium-section--dark">
        <div className="site-page-shell">
          <div className="about-premium-section-head">
            <p className="site-page-label">Nos standards</p>
            <h2>Une plateforme exigeante, du premier clic au retour du véhicule.</h2>
          </div>
          <div className="about-premium-standards">
            {serviceStandards.map((standard) => (
              <article key={standard.title} className="about-premium-standard-card">
                <div className="about-premium-standard-card__icon">
                  <i className={`fas ${standard.icon}`} aria-hidden />
                </div>
                <h3>{standard.title}</h3>
                <p>{standard.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="about-premium-section about-premium-experience">
        <div className="site-page-shell about-premium-experience__grid">
          <div className="about-premium-experience__visual">
            <div className="about-premium-phone">
              <div className="about-premium-phone__top" />
              <div className="about-premium-phone__screen">
                <span>GoRide</span>
                <strong>Votre trajet commence ici.</strong>
                <div className="about-premium-phone__vehicle" />
                <small>Réservation premium confirmée</small>
              </div>
            </div>
          </div>
          <div>
            <p className="site-page-label">L&apos;expérience</p>
            <h2>Un produit web pensé comme une application premium.</h2>
            <p className="about-premium-lead">
              L&apos;interface n&apos;est pas seulement décorative : elle sert la confiance,
              la vitesse de décision et la qualité perçue du service.
            </p>
            <div className="about-premium-layers">
              {experienceLayers.map((layer, index) => (
                <div key={layer} className="about-premium-layer">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <p>{layer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="about-premium-section about-premium-section--timeline">
        <div className="site-page-shell">
          <div className="about-premium-section-head about-premium-section-head--center">
            <p className="site-page-label">Notre trajectoire</p>
            <h2>Une croissance construite autour de la qualité de service.</h2>
          </div>
          <div className="about-premium-timeline">
            {milestones.map((item) => (
              <article key={item.year} className="about-premium-timeline__item">
                <span>{item.year}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.event}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="about-premium-cta">
        <div className="site-page-shell">
          <div className="about-premium-cta__inner">
            <p className="site-page-label">Prêt à rouler ?</p>
            <h2>Découvrez une location plus simple, plus belle et plus fiable.</h2>
            <p>
              Explorez le catalogue GoRide et choisissez le véhicule adapté à
              votre prochain trajet, avec une expérience digitale haut de gamme.
            </p>
            <Link href="/vehicules" className="about-premium-btn about-premium-btn--primary">
              Voir les véhicules
              <i className="fas fa-arrow-right" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
