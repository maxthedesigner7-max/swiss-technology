"use client";
import { categoryHref } from "@/lib/category-list";

import Image from "@/components/image";
import { usePathname, useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { useCategories, useCategoryLabel } from "@/components/categories-provider";
import { categoryIcon, CloseIcon, SearchIcon, TagIcon, WhatsAppIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";
import { formatAED } from "@/lib/format";
import { whatsappLink } from "@/lib/site";
import type { MenuCategory, ProductLite } from "@/lib/store-menu";
import type { SearchSuggestion } from "@/app/api/search/route";

type Result = { q: string; suggestions: SearchSuggestion[]; products: ProductLite[]; total: number };

type Option =
  | { id: string; kind: "query"; href: string; q: string }
  | { id: string; kind: "suggestion"; href: string; suggestion: SearchSuggestion }
  | { id: string; kind: "popular"; href: string; category: MenuCategory }
  | { id: string; kind: "product"; href: string; product: ProductLite }
  | { id: string; kind: "all"; href: string; total: number };

const DEBOUNCE_MS = 180;

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/** Every typed word that appears in `text`, in bold, like the big stores' search suggestions. */
function Highlight({ text, q }: { text: string; q: string }) {
  const words = [...new Set(q.toLocaleLowerCase().split(/\s+/).filter((word) => word.length >= 2))];
  const lower = text.toLocaleLowerCase();
  if (words.length === 0 || lower.length !== text.length) return <>{text}</>;
  const marked = new Array<boolean>(text.length).fill(false);
  for (const word of words) {
    for (let at = lower.indexOf(word); at >= 0; at = lower.indexOf(word, at + word.length)) {
      for (let i = at; i < at + word.length; i += 1) marked[i] = true;
    }
  }
  if (!marked.includes(true)) return <>{text}</>;
  const parts: { text: string; bold: boolean }[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const last = parts[parts.length - 1];
    if (last && last.bold === marked[i]) last.text += text[i];
    else parts.push({ text: text[i], bold: marked[i] });
  }
  return (
    <>
      {parts.map((part, index) =>
        part.bold ? (
          <strong key={index} className="font-bold text-ink">
            {part.text}
          </strong>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

/**
 * The header's search box. Typing shows matching categories, brands and
 * devices straight away (from /api/search); Enter, or "Search for …", opens
 * the full results in the shop. Works as a plain form without JavaScript.
 * Arrow keys move through the list, Escape closes it.
 */
export function HeaderSearch({ menu, className = "" }: { menu: MenuCategory[]; className?: string }) {
  const copy = useCopy();
  const t = copy.store;
  const base = copy.base;
  const router = useRouter();
  const pathname = usePathname();
  const categoryLabel = useCategoryLabel();
  const allCategories = useCategories();
  const iconFor = (key: string) => {
    const match = allCategories.find((category) => category.key === key);
    return categoryIcon(key, match?.name ?? "", match?.icon);
  };
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const request = useRef<AbortController | null>(null);

  const [value, setValue] = useState("");
  // Tied to the page it was opened on, so navigating away closes it.
  const [openFor, setOpenFor] = useState<string | null>(null);
  const open = openFor === pathname;
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);

  const q = value.trim();
  const shopSearch = (text: string) => `${base}/shop?q=${encodeURIComponent(text)}`;

  function close() {
    setOpenFor(null);
    setActive(-1);
  }

  function onInput(next: string) {
    setValue(next);
    setOpenFor(pathname);
    setActive(-1);
    window.clearTimeout(timer.current);
    request.current?.abort();
    const text = next.trim();
    if (text.length < 2) {
      setResult(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    timer.current = window.setTimeout(async () => {
      const controller = new AbortController();
      request.current = controller;
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(text)}&lang=${copy.locale}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(String(response.status));
        setResult((await response.json()) as Result);
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        setResult({ q: text, suggestions: [], products: [], total: 0 });
      } finally {
        if (request.current === controller) setLoading(false);
      }
    }, DEBOUNCE_MS);
  }

  // The rows the arrow keys move through, in display order.
  const options: Option[] = [];
  if (q.length >= 2) {
    options.push({ id: "query", kind: "query", href: shopSearch(q), q });
    const fresh = result && result.q === q ? result : null;
    for (const suggestion of fresh?.suggestions ?? []) {
      const href =
        suggestion.kind === "category"
          ? categoryHref(base, suggestion.key)
          : `${base}/shop?brand=${encodeURIComponent(suggestion.name)}`;
      options.push({ id: `s-${suggestion.kind}-${suggestion.kind === "category" ? suggestion.key : suggestion.name}`, kind: "suggestion", href, suggestion });
    }
    for (const product of fresh?.products ?? []) {
      options.push({ id: `p-${product.slug}`, kind: "product", href: `${base}/products/${product.slug}`, product });
    }
    if (fresh && fresh.total > fresh.products.length) {
      options.push({ id: "all", kind: "all", href: shopSearch(q), total: fresh.total });
    }
  } else {
    for (const category of [...menu].filter((entry) => entry.count > 0).sort((a, b) => b.count - a.count).slice(0, 6)) {
      options.push({ id: `c-${category.key}`, kind: "popular", href: categoryHref(base, category.key), category });
    }
  }

  const showList = open && (options.length > 0 || loading);
  const optionId = (index: number) => `${listId}-${index}`;
  const fresh = result && result.q === q ? result : null;
  const firstProduct = options.findIndex((option) => option.kind === "product");

  function go(href: string) {
    close();
    inputRef.current?.blur();
    router.push(href);
  }

  return (
    <div
      className={`relative ${className}`}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close();
      }}
    >
      {/* Dims the page while the suggestions are open, like the big stores. Phones have the search on
          its own row, so their header is 100px tall (see site-header.tsx). */}
      {showList && <div className="anim-fade fixed inset-0 top-[100px] z-0 bg-black/40 sm:top-14 lg:top-[70px]" aria-hidden="true" onMouseDown={close} />}

      <form
        role="search"
        action={`${base}/shop`}
        className="relative z-10"
        onSubmit={(event) => {
          event.preventDefault();
          const chosen = active >= 0 ? options[active] : undefined;
          if (chosen) go(chosen.href);
          else if (q) go(shopSearch(q));
        }}
      >
        <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" />
        <input
          ref={inputRef}
          type="search"
          name="q"
          value={value}
          onChange={(event) => onInput(event.target.value)}
          onFocus={() => setOpenFor(pathname)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              close();
              return;
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              if (!open) setOpenFor(pathname);
              const step = event.key === "ArrowDown" ? 1 : -1;
              setActive((current) => {
                const next = current + step;
                if (next < -1) return options.length - 1;
                if (next >= options.length) return -1;
                return next;
              });
            }
          }}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchLabel}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          enterKeyHint="search"
          className={`h-10 w-full bg-white ps-10 text-base text-ink outline-none sm:text-sm placeholder:text-faint [&::-webkit-search-cancel-button]:hidden ${
            value ? "pe-10" : "pe-3"
          } ${showList ? "rounded-t-md" : "rounded-md"}`}
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              onInput("");
              inputRef.current?.focus();
            }}
            className="absolute end-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded text-ink-soft hover:bg-surface"
            aria-label={t.clearSearch}
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        )}
      </form>

      {showList && (
        <div
          className="anim-drop fixed inset-x-0 top-[100px] z-10 max-h-[calc(100dvh-100px)] overflow-y-auto border-t border-rule bg-white text-ink shadow-2xl sm:absolute sm:inset-x-0 sm:top-full sm:max-h-[70vh] sm:rounded-b-md sm:border-t"
          onMouseDown={(event) => event.preventDefault() /* keep focus in the input */}
        >
          {q.length < 2 && options.length > 0 && (
            <p className="px-4 pb-1 pt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-faint rtl:tracking-normal">
              {t.searchPopular}
            </p>
          )}
          <ul id={listId} role="listbox" aria-label={t.searchLabel} className="py-1.5">
            {options.map((option, index) => {
              const isActive = index === active;
              const row = `flex w-full items-center gap-3 px-4 text-start text-sm ${isActive ? "bg-surface" : "hover:bg-surface"}`;
              return (
                <li key={option.id} id={optionId(index)} role="option" aria-selected={isActive}>
                  {index === firstProduct && (
                    <p className="mt-1 border-t border-line px-4 pb-1 pt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-faint rtl:tracking-normal">
                      {t.searchProducts}
                    </p>
                  )}
                  <a
                    href={option.href}
                    onClick={(event) => {
                      event.preventDefault();
                      go(option.href);
                    }}
                    onMouseEnter={() => setActive(index)}
                    className={`${row} ${option.kind === "product" ? "py-2" : "py-2"}`}
                  >
                    {option.kind === "query" && (
                      <>
                        <SearchIcon className="h-4 w-4 shrink-0 text-faint" />
                        <span className="min-w-0 truncate text-ink-soft" dir="auto">
                          {fill(t.searchFor, { q: option.q })}
                        </span>
                      </>
                    )}
                    {option.kind === "suggestion" && (
                      <>
                        {option.suggestion.kind === "category" ? (
                          (() => {
                            const Icon = iconFor(option.suggestion.key);
                            return (
                              <span className="icon-tile h-7 w-7">
                                <Icon className="h-3.5 w-3.5" />
                              </span>
                            );
                          })()
                        ) : (
                          <span className="icon-tile h-7 w-7">
                            <TagIcon className="h-3.5 w-3.5" />
                          </span>
                        )}
                        <span className="min-w-0 flex-1 truncate text-ink-soft">
                          <Highlight
                            text={option.suggestion.kind === "category" ? option.suggestion.label : option.suggestion.name}
                            q={q}
                          />
                        </span>
                        <span className="shrink-0 text-xs text-brand">
                          {option.suggestion.kind === "category" ? t.tagCategory : t.tagBrand} · {option.suggestion.count}
                        </span>
                      </>
                    )}
                    {option.kind === "popular" && (
                      <>
                        {(() => {
                          const Icon = iconFor(option.category.key);
                          return (
                            <span className="icon-tile h-7 w-7">
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                          );
                        })()}
                        <span className="min-w-0 flex-1 truncate text-ink-soft">{categoryLabel(option.category.key)}</span>
                        <span className="shrink-0 text-xs text-faint">{fill(option.category.count === 1 ? t.device : t.devices, { n: option.category.count })}</span>
                      </>
                    )}
                    {option.kind === "product" && (
                      <>
                        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded bg-surface">
                          {option.product.image && (
                            <Image src={option.product.image} alt="" fill sizes="48px" className="object-cover" />
                          )}
                        </span>
                        <span className="line-clamp-2 min-w-0 flex-1 leading-snug text-ink-soft" dir="auto">
                          <Highlight text={option.product.name} q={q} />
                        </span>
                        <span className="shrink-0 text-end">
                          {option.product.oldPrice && option.product.oldPrice > option.product.price && (
                            <span className="block text-xs text-faint line-through">{formatAED(option.product.oldPrice)}</span>
                          )}
                          <span className="block text-sm font-bold text-ink">{formatAED(option.product.price)}</span>
                        </span>
                      </>
                    )}
                    {option.kind === "all" && (
                      <span className="w-full py-1 text-center text-sm font-semibold text-brand">
                        {fill(t.searchAll, { n: option.total })}
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
          {q.length >= 2 && loading && !fresh && (
            <div className="border-t border-line px-4 pb-3 pt-2" aria-label={t.searching} role="status">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-center gap-3 py-2">
                  <span className="skeleton h-12 w-12 shrink-0" />
                  <span className="flex-1 space-y-2">
                    <span className="skeleton block h-3 w-3/4" />
                    <span className="skeleton block h-3 w-1/3" />
                  </span>
                  <span className="skeleton h-4 w-16" />
                </div>
              ))}
            </div>
          )}
          {q.length >= 2 && fresh && fresh.total === 0 && fresh.suggestions.length === 0 && (
            <div className="px-4 pb-4">
              <p className="text-sm font-semibold text-ink" dir="auto">
                {fill(t.searchNone, { q })}
              </p>
              <p className="mt-1 text-xs text-muted">{t.searchTry}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[...menu]
                  .filter((entry) => entry.count > 0)
                  .sort((a, b) => b.count - a.count)
                  .slice(0, 4)
                  .map((category) => {
                    const href = categoryHref(base, category.key);
                    return (
                      <a
                        key={category.key}
                        href={href}
                        onClick={(event) => {
                          event.preventDefault();
                          go(href);
                        }}
                        className="rounded-full border border-rule px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink"
                      >
                        {categoryLabel(category.key)}
                      </a>
                    );
                  })}
              </div>
              <a
                href={whatsappLink(fill(t.searchAskMessage, { q }))}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
              >
                <WhatsAppIcon className="h-4 w-4" />
                {t.searchAsk}
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
