"use client";

import Image from "next/image";
import { VEHICLE_IMAGE_PATHS } from "@/lib/vehicle-images";

const MARQUEE_IMAGES = [...VEHICLE_IMAGE_PATHS, ...VEHICLE_IMAGE_PATHS];

export function VehicleMarquee() {
  return (
    <section className="vehicle-marquee" aria-hidden>
      <div className="vehicle-marquee-track">
        {MARQUEE_IMAGES.map((src, i) => (
          <div key={`${src}-${i}`} className="vehicle-marquee-item">
            <Image src={src} alt="" fill unoptimized className="vehicle-marquee-img" sizes="180px" />
          </div>
        ))}
      </div>
    </section>
  );
}
