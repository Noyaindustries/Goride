"use client";

import type { PublicHomeData } from "@/lib/public/home-data";
import { formatHourlyPrice } from "@/lib/format";

type Props = {
  stats: PublicHomeData["stats"] | null;
};

export function HomeLiveBanner({ stats }: Props) {
  if (!stats) return null;

  const items = [
    {
      icon: "fa-circle-check",
      label: "Disponibles maintenant",
      value: String(stats.availableNow),
      tone: "success" as const,
    },
    {
      icon: "fa-route",
      label: "Locations en cours",
      value: String(stats.activeRentals),
      tone: "info" as const,
    },
    {
      icon: "fa-tag",
      label: "Tarif moyen / h",
      value:
        stats.avgPricePerDay != null
          ? formatHourlyPrice(stats.avgPricePerDay, "XOF")
          : "—",
      tone: "gold" as const,
    },
    {
      icon: "fa-flag-checkered",
      label: "Trajets terminés",
      value: `${stats.completedTrips.toLocaleString("fr-FR")}+`,
      tone: "neutral" as const,
    },
  ];

  return (
    <section className="home-live-banner" aria-label="Disponibilité en direct">
      <div className="home-live-inner">
        <div className="home-live-pulse" aria-hidden>
          <span className="home-live-dot" />
          <span className="home-live-status">En direct</span>
        </div>
        <div className="home-live-grid">
          {items.map((item) => (
            <div
              key={item.label}
              className={`home-live-item home-live-item--${item.tone}`}
            >
              <span className="home-live-icon" aria-hidden>
                <i className={`fas ${item.icon}`} />
              </span>
              <div className="home-live-text">
                <div className="home-live-value">{item.value}</div>
                <div className="home-live-label">{item.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
