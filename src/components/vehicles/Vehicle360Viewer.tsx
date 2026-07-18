"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VehicleImage } from "@/components/vehicles/VehicleImage";

type Vehicle360ViewerProps = {
  frames: string[];
  alt: string;
};

export function Vehicle360Viewer({ frames, alt }: Vehicle360ViewerProps) {
  const [index, setIndex] = useState(0);
  const dragging = useRef(false);
  const lastX = useRef(0);
  const accum = useRef(0);

  const frameCount = frames.length;
  const current = frames[index] ?? frames[0];

  const step = useCallback(
    (delta: number) => {
      if (frameCount <= 1) return;
      accum.current += delta;
      const threshold = 18;
      while (Math.abs(accum.current) >= threshold) {
        const dir = accum.current > 0 ? 1 : -1;
        accum.current -= dir * threshold;
        setIndex((i) => (i + dir + frameCount) % frameCount);
      }
    },
    [frameCount],
  );

  useEffect(() => {
    function onUp() {
      dragging.current = false;
    }
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchend", onUp);
    return () => {
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchend", onUp);
    };
  }, []);

  if (!current) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-900">
      <div
        className="relative aspect-[16/10] cursor-grab select-none active:cursor-grabbing"
        onMouseDown={(e) => {
          dragging.current = true;
          lastX.current = e.clientX;
        }}
        onMouseMove={(e) => {
          if (!dragging.current) return;
          step(e.clientX - lastX.current);
          lastX.current = e.clientX;
        }}
        onTouchStart={(e) => {
          dragging.current = true;
          lastX.current = e.touches[0]?.clientX ?? 0;
        }}
        onTouchMove={(e) => {
          if (!dragging.current) return;
          const x = e.touches[0]?.clientX ?? lastX.current;
          step(x - lastX.current);
          lastX.current = x;
        }}
        role="img"
        aria-label={`Vue 360° — ${alt}`}
      >
        <VehicleImage src={current} alt={alt} className="pointer-events-none" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4">
          <p className="text-sm font-medium text-white">Vue 360° extérieure</p>
          <p className="text-xs text-white/80">Glissez pour faire tourner · {index + 1}/{frameCount}</p>
        </div>
      </div>
      {frameCount > 1 ? (
        <input
          type="range"
          min={0}
          max={frameCount - 1}
          value={index}
          onChange={(e) => setIndex(Number(e.target.value))}
          className="w-full accent-emerald-600"
          aria-label="Position vue 360"
        />
      ) : null}
    </div>
  );
}
