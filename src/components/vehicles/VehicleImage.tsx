"use client";

import Image from "next/image";
import { useState } from "react";
import { shouldUnoptimizeImageSrc } from "@/lib/images/optimize";

type VehicleImageProps = {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
};

export function VehicleImage({
  src,
  alt,
  className = "",
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  priority = false,
}: VehicleImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 ${className}`}
      >
        <span className="text-6xl opacity-40">🚗</span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized={shouldUnoptimizeImageSrc(src)}
      loading={priority ? undefined : "lazy"}
      quality={priority ? 85 : 75}
      className={`object-cover ${className}`}
      sizes={sizes}
      priority={priority}
      onError={() => setFailed(true)}
    />
  );
}
