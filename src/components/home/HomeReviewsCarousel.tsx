"use client";

import { useCallback, useEffect, useState } from "react";
import { SectionHeader } from "./SectionHeader";

const REVIEWS = [
  {
    initials: "KY",
    name: "Kouadio Yao",
    loc: "Abidjan, Côte d'Ivoire",
    stars: 5,
    text: "Service irréprochable et véhicules impeccables. Check-in digital en moins de 2 minutes à Cocody. GoRide est la référence à Abidjan.",
  },
  {
    initials: "AK",
    name: "Awa Koné",
    loc: "Bouaké, Côte d'Ivoire",
    stars: 5,
    text: "Réservation très simple, équipe professionnelle et flotte premium parfaitement entretenue. Je recommande à tous mes collaborateurs.",
  },
  {
    initials: "SZ",
    name: "Serge Zézé",
    loc: "Yamoussoukro, Côte d'Ivoire",
    stars: 4,
    text: "Un service client réactif et des véhicules haut de gamme. Mon déplacement s'est déroulé sans accroc grâce à GoRide.",
  },
  {
    initials: "FD",
    name: "Fatou Diallo",
    loc: "San-Pédro, Côte d'Ivoire",
    stars: 5,
    text: "Tarifs clairs en FCFA, paiement Mobile Money fluide. Exactement ce qu'il nous fallait pour nos missions portuaires.",
  },
] as const;

function Stars({ count }: { count: number }) {
  return (
    <div className="review-stars" aria-label={`${count} étoiles sur 5`}>
      {Array.from({ length: count }).map((_, j) => (
        <i key={j} className="fas fa-star" />
      ))}
      {count === 4 ? <i className="fas fa-star-half-alt" /> : null}
    </div>
  );
}

function ReviewCard({
  review,
  variant = "default",
}: {
  review: (typeof REVIEWS)[number];
  variant?: "default" | "featured" | "marquee";
}) {
  return (
    <article className={`review-card review-card--${variant}`}>
      <div className="review-quote" aria-hidden>
        &ldquo;
      </div>
      <Stars count={review.stars} />
      <p className="review-text">{review.text}</p>
      <div className="review-author">
        <div className="avatar">{review.initials}</div>
        <div>
          <div className="author-name">{review.name}</div>
          <div className="author-loc">{review.loc}</div>
        </div>
      </div>
    </article>
  );
}

export function HomeReviewsCarousel() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const next = useCallback(() => {
    setActive((i) => (i + 1) % REVIEWS.length);
  }, []);

  const prev = useCallback(() => {
    setActive((i) => (i - 1 + REVIEWS.length) % REVIEWS.length);
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(next, 6000);
    return () => window.clearInterval(id);
  }, [paused, next]);

  const featured = REVIEWS[active];
  const marqueeItems = [...REVIEWS, ...REVIEWS];

  return (
    <section id="reviews" className="section-block section-block--alt reviews-carousel-section">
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

        <div
          className="reviews-featured-wrap"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
        >
          <div className="reviews-featured-track">
            {REVIEWS.map((r, i) => (
              <div
                key={r.initials}
                className={`reviews-featured-slide${i === active ? " is-active" : ""}`}
                aria-hidden={i !== active}
              >
                <ReviewCard review={r} variant="featured" />
              </div>
            ))}
          </div>
          <div className="reviews-featured-controls">
            <button type="button" className="reviews-nav-btn" onClick={prev} aria-label="Avis précédent">
              <i className="fas fa-chevron-left" aria-hidden />
            </button>
            <div className="reviews-dots" role="tablist" aria-label="Choisir un témoignage">
              {REVIEWS.map((r, i) => (
                <button
                  key={r.initials}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  aria-label={r.name}
                  className={`reviews-dot${i === active ? " is-active" : ""}`}
                  onClick={() => setActive(i)}
                />
              ))}
            </div>
            <button type="button" className="reviews-nav-btn" onClick={next} aria-label="Avis suivant">
              <i className="fas fa-chevron-right" aria-hidden />
            </button>
          </div>
          <p className="reviews-featured-meta">
            <strong>{featured.name}</strong> — {featured.loc}
          </p>
        </div>

        <div className="reviews-marquee" aria-hidden>
          <div className="reviews-marquee-track">
            {marqueeItems.map((r, i) => (
              <div key={`${r.initials}-${i}`} className="reviews-marquee-item">
                <span className="reviews-marquee-stars">
                  {Array.from({ length: r.stars }).map((_, j) => (
                    <i key={j} className="fas fa-star" />
                  ))}
                </span>
                <span className="reviews-marquee-text">&ldquo;{r.text}&rdquo;</span>
                <span className="reviews-marquee-author">
                  {r.name} · {r.loc}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
