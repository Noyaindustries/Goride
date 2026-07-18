"use client";

import Image from "next/image";
import Link from "next/link";
import type { PublicHomeBanner } from "@/lib/public/home-banners";

export function HomeConfigurableBanner({ banner }: { banner: PublicHomeBanner }) {
  const inner = (
    <div className="home-promo-banner">
      {banner.imageUrl ? (
        <span className="home-promo-banner__media" aria-hidden>
          <Image src={banner.imageUrl} alt="" fill className="home-promo-banner__img" unoptimized />
          <span className="home-promo-banner__overlay" />
        </span>
      ) : null}
      <div className="home-promo-banner__content">
        <h3 className="home-promo-banner__title">{banner.title}</h3>
        {banner.subtitle ? <p className="home-promo-banner__sub">{banner.subtitle}</p> : null}
        {banner.linkHref && banner.linkLabel ? (
          <span className="home-promo-banner__cta">
            {banner.linkLabel}
            <i className="fas fa-arrow-right" aria-hidden />
          </span>
        ) : null}
      </div>
    </div>
  );

  const body = banner.linkHref ? (
    <Link href={banner.linkHref} className="home-promo-banner-link">
      {inner}
    </Link>
  ) : (
    inner
  );

  return (
    <section className="home-promo-banner-wrap" aria-label={banner.title}>
      <div className="section-shell">{body}</div>
    </section>
  );
}
