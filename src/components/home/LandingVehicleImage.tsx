"use client";

import Image from "next/image";
import { shouldUnoptimizeImageSrc } from "@/lib/images/optimize";
import { resolveVehicleImageUrl } from "@/lib/vehicle-images";

type LandingVehicleImageProps = {
  brand: string;
  model: string;
  category: string;
  imageUrl?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
};

export function LandingVehicleImage({
  brand,
  model,
  category,
  imageUrl,
  alt,
  className = "car-photo",
  sizes = "(max-width: 768px) 100vw, 33vw",
  priority = false,
}: LandingVehicleImageProps) {
  const src = resolveVehicleImageUrl(brand, model, category, imageUrl);

  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized={shouldUnoptimizeImageSrc(src)}
      loading={priority ? undefined : "lazy"}
      quality={priority ? 85 : 75}
      className={className}
      sizes={sizes}
      priority={priority}
    />
  );
}
