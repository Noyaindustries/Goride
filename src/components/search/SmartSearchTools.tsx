"use client";

import type { SmartSearchFilters } from "@/lib/search/types";
import { VoiceSearchButton } from "./VoiceSearchButton";
import { ImageSearchButton } from "./ImageSearchButton";

type SmartSearchToolsProps = {
  extraCities?: string[];
  onFilters: (filters: Partial<SmartSearchFilters>, hint?: string) => void;
  variant?: "landing" | "page";
};

export function SmartSearchTools({ extraCities, onFilters, variant = "landing" }: SmartSearchToolsProps) {
  const btnClass =
    variant === "landing"
      ? "search-tool-btn"
      : "inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800";

  return (
    <div className={variant === "landing" ? "search-tools" : "flex flex-wrap gap-2"}>
      <VoiceSearchButton
        className={btnClass}
        extraCities={extraCities}
        onResult={(filters, interpreted) => {
          onFilters(filters, interpreted.length ? interpreted.join(" · ") : undefined);
        }}
      />
      <ImageSearchButton
        className={btnClass}
        onResult={(filters, meta) => {
          const hint =
            meta.labels.length > 0
              ? `Photo : ${meta.labels.slice(0, 3).join(", ")} (${Math.round(meta.confidence * 100)} %)`
              : "Analyse photo terminée";
          onFilters(filters, hint);
        }}
      />
    </div>
  );
}
