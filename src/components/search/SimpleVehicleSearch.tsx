"use client";

import { useEffect, useId, useState } from "react";
import type { CatalogSearchFacets } from "@/lib/search/catalog-facets";

export type SimpleVehicleSearchProps = {
  variant?: "home" | "page" | "compact";
  initialQuery?: string;
  formId?: string;
  onSubmit: (query: string, category: string) => void;
};

export function SimpleVehicleSearch({
  variant = "page",
  initialQuery = "",
  formId = "search-section",
  onSubmit,
}: SimpleVehicleSearchProps) {
  const datalistId = useId();
  const inputId = `${datalistId}-input`;
  const [query, setQuery] = useState(initialQuery);
  const [facets, setFacets] = useState<CatalogSearchFacets | null>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    void fetch("/api/search/facets")
      .then((r) => r.json())
      .then((data: CatalogSearchFacets) => setFacets(data))
      .catch(() => setFacets(null));
  }, []);

  const isCompact = variant === "compact";
  const isHome = variant === "home";

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    onSubmit(query.trim(), "");
  }

  return (
    <form
      id={formId}
      onSubmit={handleSubmit}
      className={
        isCompact
          ? "simple-search simple-search--compact"
          : isHome
            ? "simple-search simple-search--home"
            : "simple-search simple-search--page"
      }
      aria-label="Rechercher par marque, modèle ou catégorie"
    >
      <div className="simple-search__bar">
        <label htmlFor={inputId} className="sr-only">
          Marque, modèle ou catégorie
        </label>
        <i className="fas fa-search simple-search__icon" aria-hidden />
        <input
          id={inputId}
          type="search"
          list={facets?.hints?.length ? datalistId : undefined}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Toyota, RAV4, SUV, Berline…"
          className="simple-search__input"
          autoComplete="off"
        />
      </div>
      {facets?.hints?.length ? (
        <datalist id={datalistId}>
          {facets.hints.map((hint) => (
            <option key={hint} value={hint} />
          ))}
        </datalist>
      ) : null}
    </form>
  );
}
