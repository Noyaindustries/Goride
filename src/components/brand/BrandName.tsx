"use client";

import type { ElementType } from "react";
import { useBranding } from "@/components/providers/BrandingProvider";

type BrandNameProps = {
  className?: string;
  /** Affiche « Go » + accent « Ride » avec span (style logo texte) */
  split?: boolean;
  as?: ElementType;
};

export function BrandName({ className, split, as: Tag = "span" }: BrandNameProps) {
  const { appName, logoPrimary, logoAccent } = useBranding();

  if (split && logoAccent) {
    return (
      <Tag className={className}>
        {logoPrimary}
        <span>{logoAccent}</span>
      </Tag>
    );
  }

  return <Tag className={className}>{appName}</Tag>;
}
