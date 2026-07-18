"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import { parseSmartSearchResponse } from "@/lib/search/api";
import { matchCategoryFromQuery } from "@/lib/search/catalog-facets";
import type { SmartSearchFilters } from "@/lib/search/types";
import { SimpleVehicleSearch } from "./SimpleVehicleSearch";
import { VehicleSearchResultCard } from "./VehicleSearchResultCard";

export function SmartSearchEngine() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialQ = searchParams.get("q") ?? "";
  const initialCategory = searchParams.get("category") ?? "";

  const [query, setQuery] = useState(initialQ);
  const [category, setCategory] = useState(initialCategory);
  const [submittedQuery, setSubmittedQuery] = useState(initialQ);
  const [submittedCategory, setSubmittedCategory] = useState(initialCategory);
  const [vehicles, setVehicles] = useState<VehicleListItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(Boolean(initialQ || initialCategory));

  useEffect(() => {
    setQuery(initialQ);
    setSubmittedQuery(initialQ);
    setCategory(initialCategory);
    setSubmittedCategory(initialCategory);
    setHasSearched(Boolean(initialQ || initialCategory));
  }, [initialQ, initialCategory]);

  const filters = useMemo((): SmartSearchFilters => {
    const q = submittedQuery.trim();
    const fromQuery = matchCategoryFromQuery(q);
    const resolvedCategory = submittedCategory || fromQuery || undefined;
    return {
      q: q || undefined,
      category: (resolvedCategory as SmartSearchFilters["category"]) || undefined,
      onlyAvailable: false,
      sort: "relevance",
    };
  }, [submittedQuery, submittedCategory]);

  const runSearch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(filters),
      });
      const data = parseSmartSearchResponse(await res.json());
      setVehicles(data.vehicles);
    } catch {
      setVehicles([]);
      const { toast } = await import("@/lib/toast");
      toast.error("Recherche temporairement indisponible.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (!hasSearched) return;
    void runSearch();
  }, [hasSearched, runSearch]);

  function syncUrl(nextQ: string, nextCategory: string) {
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextCategory) params.set("category", nextCategory);
    const qs = params.toString();
    router.replace(qs ? `/recherche?${qs}` : "/recherche", { scroll: false });
  }

  function applySearch(nextQ: string, nextCategory: string) {
    setQuery(nextQ);
    setCategory(nextCategory);
    setSubmittedQuery(nextQ);
    setSubmittedCategory(nextCategory);
    syncUrl(nextQ, nextCategory);
    setHasSearched(true);
  }

  return (
    <div className="smart-search mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="gr-page-head">
        <p className="section-label">Catalogue</p>
        <h1>Recherche</h1>
        <p>
          Tapez une marque ou un modèle, puis validez avec Entrée pour voir les véhicules avec photos.
        </p>
      </header>

      <SimpleVehicleSearch
        variant="page"
        initialQuery={query}
        formId="recherche-form"
        onSubmit={applySearch}
      />

      <section className="mt-8" aria-live="polite">
        {!hasSearched ? (
          <p className="text-sm text-zinc-500">Lancez une recherche pour afficher les véhicules.</p>
        ) : (
          <>
            <p className="mb-4 text-sm text-zinc-600">
              {loading
                ? "Recherche en cours…"
                : `${vehicles?.length ?? 0} véhicule${(vehicles?.length ?? 0) > 1 ? "s" : ""}`}
              {submittedQuery.trim() ? (
                <span className="text-zinc-500"> pour « {submittedQuery.trim()} »</span>
              ) : null}
            </p>

            {loading ? (
              <div className="gr-vehicle-grid gr-vehicle-grid--dense">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="gr-skeleton aspect-[4/3] rounded-2xl" />
                ))}
              </div>
            ) : vehicles && vehicles.length > 0 ? (
              <div className="gr-vehicle-grid gr-vehicle-grid--dense">
                {vehicles.map((v) => (
                  <VehicleSearchResultCard key={v.id} vehicle={v} />
                ))}
              </div>
            ) : (
              <div className="gr-empty">
                <span className="gr-empty__icon" aria-hidden>
                  <i className="fas fa-magnifying-glass" />
                </span>
                <p className="gr-empty__title">Aucun véhicule trouvé</p>
                <p className="gr-empty__text">Essayez un autre terme ou une autre catégorie.</p>
                <Link href="/vehicules" className="gr-empty__cta">
                  Voir tout le catalogue
                </Link>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
