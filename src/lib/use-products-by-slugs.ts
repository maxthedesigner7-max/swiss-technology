"use client";

import { useEffect, useState } from "react";
import type { ProductView } from "@/lib/queries";

type Result = { key: string; products: ProductView[]; error: boolean };

/**
 * Fetches storefront products for a comma-separated slug key.
 * Results are stored alongside the key they belong to, so loading,
 * stale and error states are all derived rather than set in effects.
 */
export function useProductsBySlugs(key: string, enabled = true) {
  const [result, setResult] = useState<Result>({ key: "", products: [], error: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || !key) return;

    let cancelled = false;

    fetch(`/api/products?slugs=${encodeURIComponent(key)}`)
      .then((response) => {
        if (!response.ok) throw new Error("Request failed");
        return response.json();
      })
      .then((data) => {
        if (!cancelled) setResult({ key, products: data.products ?? [], error: false });
      })
      .catch(() => {
        if (!cancelled) setResult({ key, products: [], error: true });
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, key, attempt]);

  const settled = key !== "" && result.key === key;

  return {
    loading: enabled && key !== "" && !settled,
    products: settled ? result.products : [],
    error: settled && result.error,
    retry: () => setAttempt((value) => value + 1),
  };
}
