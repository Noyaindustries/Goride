"use client";

import Image from "next/image";
import Link from "next/link";
import type { PublicHomeDestination } from "@/lib/public/home-data";
import { getCityImageUrl } from "@/lib/public/home-images";
import { formatHourlyPrice } from "@/lib/format";
import { SectionHeader } from "./SectionHeader";

type Props = {
  destinations: PublicHomeDestination[];
  onSelectCity: (city: string) => void;
};

export function HomeDestinationsSection({ destinations, onSelectCity }: Props) {
  if (!destinations.length) return null;

  const top = destinations.slice(0, 6);

  return (
    <section className="home-destinations" id="destinations">
      <div className="section-inner">
        <SectionHeader
          label="Réseau GoRide"
          title="Nos destinations phares"
        />
        <div className="home-destinations-grid gr-marketing-cards-grid gr-marketing-cards-grid--tablet-2">
          {top.map((d) => {
            const imageUrl = d.imageUrl ?? getCityImageUrl(d.city);
            const ratio =
              d.vehicleCount > 0
                ? Math.round((d.availableCount / d.vehicleCount) * 100)
                : 0;
            return (
              <button
                key={d.city}
                type="button"
                className="home-destination-card"
                onClick={() => onSelectCity(d.city)}
              >
                <span className="home-destination-media" aria-hidden>
                  <Image
                    src={imageUrl}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw"
                    className="home-destination-img"
                  />
                  <span className="home-destination-media-overlay" />
                  <span className="home-destination-media-city">{d.city}</span>
                </span>
                <span className="home-destination-body">
                  <span className="home-destination-row">
                    <span className="home-destination-city">{d.city}</span>
                    {d.availableCount > 0 ? (
                      <span className="home-destination-tag">
                        <span className="home-destination-tag-dot" />
                        Dispo
                      </span>
                    ) : (
                      <span className="home-destination-tag home-destination-tag--off">
                        Complet
                      </span>
                    )}
                  </span>
                  <span className="home-destination-meta">
                    <span>
                      <strong>{d.availableCount}</strong> disponible
                      {d.availableCount > 1 ? "s" : ""}
                    </span>
                    <span>
                      {d.agencyCount} agence{d.agencyCount > 1 ? "s" : ""}
                    </span>
                  </span>
                  <span className="home-destination-bar" aria-hidden>
                    <span
                      className="home-destination-bar-fill"
                      style={{ width: `${ratio}%` }}
                    />
                  </span>
                  {d.fromPrice != null ? (
                    <span className="home-destination-price">
                      <i className="fas fa-arrow-trend-down" aria-hidden /> Dès{" "}
                      {formatHourlyPrice(d.fromPrice, "XOF")}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
        <p className="home-destinations-cta">
          <Link href="/carte" className="link-gold">
            <i className="fas fa-map-location-dot" aria-hidden /> Voir la carte
            des agences →
          </Link>
        </p>
      </div>
    </section>
  );
}
