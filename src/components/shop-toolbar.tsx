"use client";

import type { ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SearchIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";

const SORTS = [
  { value: "relevance", label: "bestMatch" },
  { value: "newest", label: "newest" },
  { value: "price-asc", label: "priceLow" },
  { value: "price-desc", label: "priceHigh" },
  { value: "discount", label: "biggestDiscount" },
  { value: "popular", label: "mostViewed" },
] as const;

/**
 * Search box and sort menu above the results; `children` is the phone-only
 * Filters button. On phones the box only shows while a search is active (the
 * header's search is always on screen), which lifts the first device higher.
 */
export function ShopToolbar({ children }: { children?: ReactNode }) {
  const copy = useCopy();
  const base = copy.base;
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  // While searching, the default order is best match; otherwise newest first.
  const defaultSort = q ? "relevance" : "newest";
  const sort = params.get("sort") ?? defaultSort;
  const options = q ? SORTS : SORTS.filter((option) => option.value !== "relevance");

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    const nextQuery = key === "q" ? value : q;
    if (key === "sort" ? value !== (nextQuery ? "relevance" : "newest") : value) next.set(key, value);
    else next.delete(key);
    // A sort that only made sense with a search goes away when the search does.
    if (key === "q" && !value && next.get("sort") === "relevance") next.delete("sort");
    const qs = next.toString();
    router.push(qs ? `${base}/shop?${qs}` : `${base}/shop`, { scroll: false });
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <form
        action={`${base}/shop`}
        className={`relative w-full sm:flex-1 ${q ? "" : "max-sm:hidden"}`}
        onSubmit={(event) => {
          event.preventDefault();
          const value = String(new FormData(event.currentTarget).get("q") ?? "").trim();
          update("q", value);
        }}
      >
        <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
        <input
          key={q}
          type="search"
          name="q"
          defaultValue={q}
          placeholder={copy.shop.searchPlaceholder}
          className="field ps-9"
          aria-label={copy.shop.search}
        />
      </form>

      <div className="flex items-center gap-2">
        {children}
        <label className="flex flex-1 items-center gap-2 text-xs text-muted sm:flex-none">
          <span className="hidden whitespace-nowrap sm:inline">{copy.shop.sort}</span>
          <select
            value={sort}
            onChange={(event) => update("sort", event.target.value)}
            className="field w-full py-2.5 text-xs font-semibold text-ink sm:w-auto"
            aria-label={copy.shop.sort}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {copy.shop[option.label]}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
