"use client";

import { useMemo, useState } from "react";
import { VehicleImage } from "@/components/vehicles/VehicleImage";

type VehicleImageGalleryProps = {
  images: string[];
  alt: string;
  badges?: React.ReactNode;
};

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      className="h-4 w-4"
      aria-hidden
    >
      {direction === "left" ? (
        <path
          fillRule="evenodd"
          d="M12.79 5.23a.75.75 0 0 1-.02 1.06L8.832 10l3.938 3.71a.75.75 0 1 1-1.04 1.08l-4.5-4.25a.75.75 0 0 1 0-1.08l4.5-4.25a.75.75 0 0 1 1.06.02Z"
          clipRule="evenodd"
        />
      ) : (
        <path
          fillRule="evenodd"
          d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.168 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z"
          clipRule="evenodd"
        />
      )}
    </svg>
  );
}

export function VehicleImageGallery({ images, alt, badges }: VehicleImageGalleryProps) {
  const gallery = useMemo(() => {
    const list = images.length > 0 ? images : ["/vehicles/suv.jpg"];
    return [...new Set(list)];
  }, [images]);

  const [activeIndex, setActiveIndex] = useState(0);
  const active = gallery[activeIndex] ?? gallery[0];
  const hasMultiple = gallery.length > 1;

  function goTo(index: number) {
    setActiveIndex((index + gallery.length) % gallery.length);
  }

  return (
    <div className="vehicle-gallery overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 shadow-sm">
      <div className="vehicle-gallery__stage relative aspect-16/10 w-full bg-zinc-100">
        <VehicleImage
          key={active}
          src={active}
          alt={`${alt} — photo ${activeIndex + 1}`}
          sizes="(max-width: 1024px) 100vw, 66vw"
          priority={activeIndex === 0}
          className="transition-opacity duration-300"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-black/35 to-transparent" />

        {badges}

        {hasMultiple ? (
          <>
            <span className="vehicle-gallery__count absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
              {activeIndex + 1} / {gallery.length}
            </span>

            <button
              type="button"
              onClick={() => goTo(activeIndex - 1)}
              aria-label="Photo précédente"
              className="vehicle-gallery__nav vehicle-gallery__nav--prev absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-zinc-800 shadow-md transition hover:bg-white"
            >
              <ChevronIcon direction="left" />
            </button>
            <button
              type="button"
              onClick={() => goTo(activeIndex + 1)}
              aria-label="Photo suivante"
              className="vehicle-gallery__nav vehicle-gallery__nav--next absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-zinc-800 shadow-md transition hover:bg-white"
            >
              <ChevronIcon direction="right" />
            </button>
          </>
        ) : null}
      </div>

      {hasMultiple ? (
        <div className="vehicle-gallery__thumbs grid grid-cols-3 gap-1.5 p-2 sm:grid-cols-4 sm:gap-2 sm:p-3 md:grid-cols-5">
          {gallery.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              aria-label={`Photo ${index + 1}`}
              onClick={() => setActiveIndex(index)}
              className={`relative aspect-4/3 overflow-hidden rounded-lg border-2 transition ${
                index === activeIndex
                  ? "border-emerald-600 ring-2 ring-emerald-100"
                  : "border-transparent opacity-75 hover:opacity-100"
              }`}
            >
              <VehicleImage src={src} alt="" sizes="120px" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
