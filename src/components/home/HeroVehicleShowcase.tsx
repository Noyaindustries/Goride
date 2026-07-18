"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import { formatCategory } from "@/lib/format";
import { HERO_SHOWCASE_SLIDES, resolveVehicleImageUrl } from "@/lib/vehicle-images";

export type HeroSlide = {
  src: string;
  label: string;
  tag: string;
  line: string;
};

function buildSlides(vehicles: VehicleListItem[] | null): HeroSlide[] {
  if (!vehicles?.length) {
    return HERO_SHOWCASE_SLIDES.map((s) => ({
      ...s,
      line: `Location ${s.tag.toLowerCase()} · disponible maintenant`,
    }));
  }

  const picked: HeroSlide[] = [];
  const seen = new Set<string>();

  for (const v of vehicles) {
    const src = resolveVehicleImageUrl(v.brand, v.model, v.category, v.imageUrl);
    if (seen.has(src)) continue;
    seen.add(src);
    const category = formatCategory(v.category);
    picked.push({
      src,
      label: `${v.brand} ${v.model}`,
      tag: category,
      line: category,
    });
    if (picked.length >= 6) break;
  }

  if (picked.length >= 3) return picked;

  return HERO_SHOWCASE_SLIDES.map((s) => ({
    ...s,
    line: `Location ${s.tag.toLowerCase()} · disponible maintenant`,
  }));
}

type HeroVehicleShowcaseProps = {
  vehicles: VehicleListItem[] | null;
};

/** Carrousel plein écran en arrière-plan du hero, avec libellé par slide. */
export function HeroVehicleShowcase({ vehicles }: HeroVehicleShowcaseProps) {
  const slides = useMemo(() => buildSlides(vehicles), [vehicles]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    setActive(0);
  }, [slides]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const id = window.setInterval(() => {
      setActive((i) => (i + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [slides.length]);

  return (
    <>
      <div className="hero-carousel-bg">
      {slides.map((slide, i) => (
        <article
          key={`${slide.src}-${i}`}
          className={`hero-carousel-slide ${i === active ? "is-active" : ""}`}
          aria-hidden={i !== active}
        >
          <Image
            src={slide.src}
            alt=""
            fill
            unoptimized
            priority={i === 0}
            className="hero-carousel-slide__img"
            sizes="100vw"
          />
          <span className="hero-carousel-slide__shade" aria-hidden />
        </article>
      ))}
      </div>

      {slides.length > 1 ? (
        <div className="hero-carousel-ui">
          <div className="hero-carousel-dots" role="presentation">
            {slides.map((slide, i) => (
              <button
                key={`${slide.src}-dot-${i}`}
                type="button"
                className={`hero-carousel-dot ${i === active ? "is-active" : ""}`}
                aria-label={`Photo ${i + 1}`}
                onClick={() => setActive(i)}
              />
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
