"use client";

import { useRef, useState } from "react";
import type { SmartSearchFilters } from "@/lib/search/types";
import type { ImageSearchResult } from "@/lib/search/image-classify";
import { toast } from "@/lib/toast";

type ImageSearchButtonProps = {
  onResult: (filters: Partial<SmartSearchFilters>, meta: ImageSearchResult) => void;
  className?: string;
};

export function ImageSearchButton({ onResult, className = "" }: ImageSearchButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  async function handleFile(file: File) {
    setLoading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/search/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl, mimeType: file.type || "image/jpeg" }),
      });

      if (!res.ok) throw new Error("Analyse impossible");
      const result = (await res.json()) as ImageSearchResult;
      toast.success("Photo analysée — filtres appliqués.");
      onResult(result.filters, result);
    } catch {
      toast.error("Analyse de la photo impossible.");
      onResult({}, { filters: {}, labels: [], source: "heuristic", confidence: 0 });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        className={className}
        disabled={loading}
        onClick={() => inputRef.current?.click()}
        title="Rechercher à partir d'une photo"
      >
        <i className={`fas ${loading ? "fa-spinner fa-spin" : "fa-camera"}`} aria-hidden />
        {loading ? " Analyse…" : " Photo"}
      </button>
    </>
  );
}
