"use client";

import Image from "next/image";
import Link from "next/link";
import type { PublicHomeCategory } from "@/lib/public/home-data";
import { getCategoryImageUrl } from "@/lib/public/home-images";
import { formatHourlyPrice } from "@/lib/format";
import { SectionHeader } from "./SectionHeader";

const CATEGORY_ICONS: Record<string, string> = {
  economique: "fa-car",
  compacte: "fa-car-side",
  suv: "fa-truck-monster",
  premium: "fa-gem",
  luxe: "fa-crown",
  electrique: "fa-bolt",
  utilitaire: "fa-truck",
  berline: "fa-car-rear",
};

const CATEGORY_TAGLINES: Record<string, string> = {
  economique: "Le bon rapport qualité-prix",
  compacte: "Maniable et économe",
  suv: "Espace et polyvalence",
  premium: "Confort et finitions",
  luxe: "Expérience d'exception",
  electrique: "100 % électrique, 0 émission",
  utilitaire: "Pour vos transports",
  berline: "Élégance et confort",
};

type Props = {
  categories: PublicHomeCategory[];
};

export function HomeCategoriesSection({ categories }: Props) {
  if (!categories.length) return null;

  return (
    <section className="home-categories">
      <div className="section-inner">
        <SectionHeader
          label="Catalogue"
          title="Trouvez le véhicule qui vous ressemble"
        />
        <div className="home-categories-grid gr-marketing-cards-grid gr-marketing-cards-grid--tablet-2">
          {categories.map((cat, index) => {
            const imageUrl = cat.imageUrl ?? getCategoryImageUrl(cat.category);
            return (
              <Link
                key={cat.category}
                href={`/vehicules?category=${encodeURIComponent(cat.category)}`}
                className="home-category-card"
                style={
                  { ["--cat-index" as never]: index } as React.CSSProperties
                }
              >
                <span className="home-category-media" aria-hidden>
                  <Image
                    src={imageUrl}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1100px) 33vw, 200px"
                    className="home-category-img"
                  />
                  <span className="home-category-media-overlay" />
                  <span className="home-category-icon" aria-hidden>
                    <i
                      className={`fas ${
                        CATEGORY_ICONS[cat.category] ?? "fa-car"
                      }`}
                    />
                  </span>
                </span>
                <span className="home-category-body">
                  <span className="home-category-label">{cat.label}</span>
                  <span className="home-category-tagline">
                    {CATEGORY_TAGLINES[cat.category] ?? "Découvrir cette gamme"}
                  </span>
                </span>
                <span className="home-category-foot">
                  <span className="home-category-meta">
                    <i className="fas fa-circle-check" aria-hidden />{" "}
                    {cat.availableCount} dispo
                  </span>
                  {cat.fromPrice != null ? (
                    <span className="home-category-price">
                      Dès {formatHourlyPrice(cat.fromPrice, "XOF")}
                    </span>
                  ) : null}
                </span>
                <span className="home-category-arrow" aria-hidden>
                  <i className="fas fa-arrow-right" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
