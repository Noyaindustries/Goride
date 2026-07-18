"use client";

import { useState } from "react";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import type { InteriorHotspot } from "@/lib/fleet/vehicle-specs";

type VehicleInteriorTourProps = {
  imageUrl: string;
  alt: string;
  hotspots: InteriorHotspot[];
};

export function VehicleInteriorTour({ imageUrl, alt, hotspots }: VehicleInteriorTourProps) {
  const [active, setActive] = useState<InteriorHotspot | null>(null);

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-900">
        <div className="relative aspect-[2/1] max-h-[420px] w-full">
          <VehicleImage
            src={imageUrl}
            alt={alt}
            className="scale-110 object-cover object-center"
          />
          {hotspots.map((spot) => (
            <button
              key={spot.id}
              type="button"
              className={`absolute z-10 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-xs font-bold shadow-lg transition ${
                active?.id === spot.id
                  ? "border-white bg-emerald-500 text-white"
                  : "border-emerald-400/80 bg-white/95 text-emerald-800 hover:scale-110"
              }`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
              onClick={() => setActive(spot)}
              aria-label={spot.label}
            >
              +
            </button>
          ))}
        </div>
        <p className="bg-zinc-950 px-4 py-2 text-xs text-zinc-400">
          Visite virtuelle intérieure — cliquez sur les points d&apos;intérêt
        </p>
      </div>

      {active ? (
        <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
          <p className="font-semibold text-emerald-900">{active.label}</p>
          {active.description ? (
            <p className="mt-1 text-sm text-emerald-800">{active.description}</p>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-zinc-500">
          Sélectionnez un repère sur l&apos;habitacle pour afficher les détails.
        </p>
      )}
    </div>
  );
}
