"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { SearchIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";

const SORTS = [
  { value: "newest", label: "newest" },
  { value: "price-asc", label: "priceLow" },
  { value: "price-desc", label: "priceHigh" },
  { value: "popular", label: "mostViewed" },
] as const;

export function ShopToolbar({ resultCount }: { resultCount: number }) {
  const copy = useCopy();
  const base = copy.base;
  const router = useRouter();
  const params = useSearchParams();
  const sort = params.get("sort") ?? "newest";
  const q = params.get("q") ?? "";
  const [countBefore, countAfter = ""] = (
    resultCount === 1 ? copy.shop.countOne : copy.shop.countMany
  ).split("{n}");

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`${base}/shop?${next.toString()}`);
  }

  return (
    <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
      <form
        action={`${base}/shop`}
        className="relative w-full sm:max-w-sm"
        onSubmit={(event) => {
          event.preventDefault();
          const value = String(new FormData(event.currentTarget).get("q") ?? "").trim();
          update("q", value);
        }}
      >
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder={copy.shop.searchPlaceholder}
          className="field pl-9"
          aria-label={copy.shop.search}
        />
      </form>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <span className="text-xs text-muted">
          {countBefore}
          <strong className="font-semibold text-ink">{resultCount}</strong>
          {countAfter}
        </span>
        <label className="flex items-center gap-2 text-xs text-muted">
          <span className="hidden sm:inline">{copy.shop.sort}</span>
          <select
            value={sort}
            onChange={(event) => update("sort", event.target.value)}
            className="field w-auto py-2 text-xs"
            aria-label={copy.shop.sort}
          >
            {SORTS.map((option) => (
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
