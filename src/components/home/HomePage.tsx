"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { LandingNav } from "./LandingNav";
import { buildCatalogUrl, buildRechercheUrl } from "@/lib/home-search";
import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import { HomePromoStrip } from "./HomePromoStrip";
import { FlashOffersBanner } from "@/components/promotions/FlashOffersBanner";
import { HeroVehicleShowcase } from "./HeroVehicleShowcase";
import { SimpleVehicleSearch } from "@/components/search/SimpleVehicleSearch";
import { TrustBar } from "./TrustBar";
import { HomeModal } from "./HomeModal";
import {
  AppDownloadSection,
  FaqSection,
  FeaturesSection,
  FinalCtaSection,
  HowItWorksSection,
  LandingFooter,
} from "./HomeMoreSections";
import { HomeReviewsCarousel } from "./HomeReviewsCarousel";
import { HomeCategoriesSection } from "./HomeCategoriesSection";
import { HomeLiveBanner } from "./HomeLiveBanner";
import { HomeServicesStrip } from "./HomeServicesStrip";
import { HomeCuratedSections } from "./HomeCuratedSections";
import { HomePlacementBanner } from "./HomePlacementBanner";
import { HomeVehicleStrip } from "./HomeVehicleStrip";
import { FleetSection } from "./HomeSections";
import { type ModalType, type ReservePayload } from "./fleet-data";
import { useHomeData, type UseHomeDataOptions } from "./useHomeData";
import { MARKETING_LIGHT_CLASS } from "@/lib/marketing-theme";

const features = [
  {
    key: "fleet",
    icon: "fa-car-side",
    title: "Flotte contrôlée",
    short: "Entretien régulier et véhicules récents",
    long: "Chaque véhicule est inspecté avant chaque location. Kilométrage, état et équipements sont suivis pour garantir un standard constant.",
  },
  {
    key: "payment",
    icon: "fa-credit-card",
    title: "Paiement sécurisé",
    short: "Stripe, facturation claire et reçu immédiat",
    long: "Réglez en ligne en toute sécurité. Le montant est détaillé avant confirmation : durée, options et taxes incluses, sans frais cachés.",
  },
  {
    key: "support",
    icon: "fa-headset",
    title: "Assistance dédiée",
    short: "Équipe disponible 24h/24, 7j/7",
    long: "Une équipe locale vous accompagne avant, pendant et après la location : modification de dates, dépannage ou question sur le contrat.",
  },
  {
    key: "digital",
    icon: "fa-mobile-alt",
    title: "Parcours 100 % en ligne",
    short: "Recherche, réservation et suivi digitalisés",
    long: "Sélectionnez votre véhicule, validez vos dates et finalisez la réservation depuis votre espace client, sans paperasse inutile.",
  },
];

const featureVisIcons: Record<string, string> = {
  fleet: "fa-car-side",
  payment: "fa-credit-card",
  support: "fa-headset",
  digital: "fa-mobile-alt",
};

export function HomePage(props: UseHomeDataOptions = {}) {
  const {
    search,
    fleetPill,
    setFleetPill,
    vehicles,
    vehiclesLoading,
    stats,
    homeData,
  } = useHomeData(props);

  const [activeFeature, setActiveFeature] = useState(0);
  const [modalType, setModalType] = useState<ModalType | null>(null);
  const [reserve, setReserve] = useState<ReservePayload>({});

  const openModal = useCallback((type: ModalType, payload?: ReservePayload) => {
    if (payload) setReserve(payload);
    setModalType(type);
  }, []);

  const closeModal = useCallback(() => setModalType(null), []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleReserveVehicle = useCallback(
    (vehicle: VehicleListItem) => {
      const name = `${vehicle.brand} ${vehicle.model}`;
      openModal("reserve", {
        vehicleId: vehicle.id,
        carName: name,
        startDate: search.startDate,
        endDate: search.endDate,
        agencyCity:
          search.pickupLocation?.city ||
          search.pickupLocation?.label ||
          vehicle.agencyCity,
      });
    },
    [openModal, search.endDate, search.pickupLocation, search.startDate],
  );

  const router = useRouter();
  const catalogHref = buildCatalogUrl(search);
  const bestPriceVehicles = homeData?.vehicleSections?.bestPrice ?? [];

  const goToSimpleSearch = useCallback(
    (query: string, category: string) => {
      router.push(buildRechercheUrl(query, category));
    },
    [router],
  );

  const heroStats = [
    { icon: "fa-car-side", value: stats ? `${stats.vehicles}+` : "—", label: "Véhicules" },
    { icon: "fa-star", value: stats ? `${stats.satisfaction}%` : "—", label: "Satisfaction" },
    { icon: "fa-headset", value: stats?.support ?? "24/7", label: "Assistance" },
  ];

  return (
    <div className={`landing ${MARKETING_LIGHT_CLASS}`}>
      <LandingNav
        mobileSearch={
          <SimpleVehicleSearch variant="compact" onSubmit={goToSimpleSearch} />
        }
      />
      <section id="hero" className="hero-layout hero-layout--carousel">
        <HeroVehicleShowcase vehicles={vehicles} />
        <div className="hero-scrim" aria-hidden />
        <div className="hero-inner">
          <div className="hero-content">
            <p className="hero-eyebrow">
              <span className="hero-eyebrow-dot" aria-hidden />
              <i className="fas fa-map-marker-alt" aria-hidden />
              <span className="hero-eyebrow-copy">
                <span>Côte d&apos;Ivoire</span>
                <span className="hero-eyebrow-sep" aria-hidden>
                  {" "}
                  ·{" "}
                </span>
                <span>Location ouverte 24h/24, 7j/7</span>
              </span>
            </p>
            <h1 className="hero-title">
              La location de véhicule,
              <br />
              <em className="hero-title-accent">réinventée</em>{" "}
              <span className="hero-title-accent">en Côte d&apos;Ivoire</span>
            </h1>
            <p className="hero-sub">
              Flotte premium entretenue, tarifs en FCFA à l&apos;heure — location horaire, journalière
              ou avec chauffeur à Abidjan et hors Abidjan.
            </p>
            <ul className="hero-perks">
              <li>
                <span className="hero-perk-icon" aria-hidden>
                  <i className="fas fa-check" />
                </span>
                Disponibilité en temps réel
              </li>
              <li>
                <span className="hero-perk-icon" aria-hidden>
                  <i className="fas fa-check" />
                </span>
                Paiement Stripe sécurisé
              </li>
              <li>
                <span className="hero-perk-icon" aria-hidden>
                  <i className="fas fa-check" />
                </span>
                Support 24h/24
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="home-search-below" aria-label="Rechercher un véhicule">
        <div className="home-search-below__inner">
          <SimpleVehicleSearch variant="home" onSubmit={goToSimpleSearch} />
        </div>
      </section>

      {bestPriceVehicles.length > 0 ? (
        <div className="home-curated-stack home-curated-stack--lead">
          <HomeVehicleStrip
            id="home-best-price"
            label="Bon plan"
            title="Meilleurs prix"
            vehicles={bestPriceVehicles}
            search={search}
            catalogHref={catalogHref}
            onReserve={handleReserveVehicle}
          />
          <HomePlacementBanner banners={homeData?.banners} placement="after_best_price" />
        </div>
      ) : null}

      <HomeCuratedSections
        sections={homeData?.vehicleSections}
        banners={homeData?.banners}
        search={search}
        catalogHref={catalogHref}
        onReserve={handleReserveVehicle}
        excludeBestPrice
        statsItems={heroStats}
      />

      <TrustBar />

      <HomePlacementBanner banners={homeData?.banners} placement="after_trust" />

      <HomeLiveBanner stats={homeData?.stats ?? null} />

      <HomeServicesStrip />

      <HomePlacementBanner banners={homeData?.banners} placement="after_services" />

      <FlashOffersBanner />
      <HomePromoStrip onExploreFleet={() => scrollTo("fleet")} />

      <FleetSection
        vehicles={vehicles}
        loading={vehiclesLoading}
        filter={fleetPill}
        onFilter={setFleetPill}
        search={search}
        onReserve={handleReserveVehicle}
        catalogHref={catalogHref}
      />

      <HomePlacementBanner banners={homeData?.banners} placement="after_fleet" />

      <HomeCategoriesSection categories={homeData?.categories ?? []} />

      <HowItWorksSection onExploreFleet={() => scrollTo("fleet")} />

      <FeaturesSection
        features={features}
        activeIndex={activeFeature}
        onSelect={setActiveFeature}
        visIcons={featureVisIcons}
      />

      <HomePlacementBanner banners={homeData?.banners} placement="before_reviews" />

      <HomeReviewsCarousel />

      <FaqSection />

      <AppDownloadSection catalogHref={catalogHref} />

      <FinalCtaSection onSearch={() => scrollTo("search-section")} catalogHref={catalogHref} />

      <LandingFooter onContact={() => openModal("contact")} />

      <HomeModal
        open={modalType !== null}
        type={modalType}
        reserve={reserve}
        onClose={closeModal}
        onOpen={openModal}
      />
    </div>
  );
}
