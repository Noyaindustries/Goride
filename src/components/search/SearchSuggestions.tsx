"use client";

import type { SearchSuggestion } from "@/lib/search/types";
import type { SmartSearchFilters } from "@/lib/search/types";

type SearchSuggestionsProps = {
  suggestions: SearchSuggestion[];
  onSelect: (payload: Partial<SmartSearchFilters>) => void;
  loading?: boolean;
};

export function SearchSuggestions({ suggestions, onSelect, loading }: SearchSuggestionsProps) {
  if (loading) {
    return (
      <p className="text-xs text-zinc-500" aria-live="polite">
        Chargement des suggestions…
      </p>
    );
  }

  if (!suggestions.length) return null;

  return (
    <div className="flex flex-wrap gap-2" aria-label="Suggestions">
      {suggestions.map((s) => (
        <button
          key={`${s.type}-${s.value}`}
          type="button"
          className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100"
          onClick={() => s.payload && onSelect(s.payload)}
        >
          {s.type === "recent" && <i className="fas fa-clock mr-1 opacity-70" aria-hidden />}
          {s.type === "trend" && <i className="fas fa-fire mr-1 opacity-70" aria-hidden />}
          {s.label}
        </button>
      ))}
    </div>
  );
}
