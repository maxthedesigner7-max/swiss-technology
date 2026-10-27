"use client";

import Image from "@/components/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronRightIcon, SearchIcon } from "@/components/icons";
import { Avatar, StatusPill } from "@/components/admin/ui-kit";
import type { SearchResult } from "@/app/api/admin/search/route";

export type PaletteLink = { href: string; label: string; group: string };

type Item =
  | { kind: "link"; href: string; title: string; subtitle: string }
  | { kind: "result"; href: string; result: SearchResult };

const TYPE_LABELS: Record<SearchResult["type"], string> = {
  order: "Orders",
  product: "Products",
  customer: "Customers",
};

/**
 * Ctrl/Cmd+K search for the admin: jump to any page you can open, or find an
 * order, product or customer. Results come from /api/admin/search, which
 * respects the signed-in person's permissions.
 */
export function CommandPalette({
  open,
  onOpenChange,
  links,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  links: PaletteLink[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);

  function close() {
    onOpenChange(false);
    setQuery("");
    setResults([]);
    setActive(0);
  }

  // Ctrl+K / Cmd+K anywhere in the admin.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Debounced server search once there are two characters.
  useEffect(() => {
    const term = query.trim();
    if (!open || term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/admin/search?q=${encodeURIComponent(term)}`, { signal: controller.signal });
        const data = (await response.json()) as { results?: SearchResult[] };
        setResults(data.results ?? []);
      } catch {
        // Aborted by the next keystroke, or offline: keep the last results.
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  if (!open) return null;

  const term = query.trim().toLowerCase();
  const pageItems: Item[] = links
    .filter((link) => !term || link.label.toLowerCase().includes(term) || link.group.toLowerCase().includes(term))
    .slice(0, term ? 5 : 8)
    .map((link) => ({ kind: "link", href: link.href, title: link.label, subtitle: link.group }));
  const resultItems: Item[] = term.length >= 2 ? results.map((result) => ({ kind: "result", href: result.href, result })) : [];
  const items = [...pageItems, ...resultItems];
  const current = Math.min(active, Math.max(0, items.length - 1));

  function go(item: Item | undefined) {
    if (!item) return;
    close();
    router.push(item.href);
  }

  // Section headings appear before the first item of each group.
  const sectionOf = (item: Item) => (item.kind === "link" ? "Go to" : TYPE_LABELS[item.result.type]);

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-3 pt-[10vh] print:hidden" role="dialog" aria-modal="true" aria-label="Search the admin">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={close} aria-hidden="true" />
      <div className="animate-rise relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-white shadow-2xl [--delay:0ms]">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <SearchIcon className="h-5 w-5 shrink-0 text-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") close();
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive(Math.min(items.length - 1, current + 1));
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive(Math.max(0, current - 1));
              }
              if (event.key === "Enter") {
                event.preventDefault();
                go(items[current]);
              }
            }}
            placeholder="Search orders, products, customers or pages…"
            className="h-14 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
            aria-label="Search"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-activedescendant={items.length ? `palette-item-${current}` : undefined}
          />
          {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-brand" aria-hidden="true" />}
          <kbd className="hidden rounded border border-line px-1.5 text-[10px] font-semibold text-faint sm:inline">Esc</kbd>
        </div>

        <ul id="palette-results" role="listbox" className="max-h-[60vh] overflow-y-auto p-2">
          {items.length === 0 && (
            <li className="px-3 py-8 text-center text-sm text-muted">
              {term.length >= 2 && !loading ? `Nothing matches “${query.trim()}”.` : "Type at least two letters to search."}
            </li>
          )}
          {items.map((item, index) => {
            const section = sectionOf(item);
            const showHeading = index === 0 || sectionOf(items[index - 1]) !== section;
            const selected = index === current;
            return (
              <li key={`${item.href}-${index}`} role="presentation">
                {showHeading && (
                  <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-faint first:pt-1">
                    {section}
                  </p>
                )}
                <button
                  type="button"
                  id={`palette-item-${index}`}
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(item)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start transition ${
                    selected ? "bg-brand/[0.07]" : "hover:bg-surface"
                  }`}
                >
                  {item.kind === "result" && item.result.type === "product" ? (
                    <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-surface">
                      {item.result.image && (
                        <Image src={item.result.image} alt="" fill sizes="36px" className="object-cover" />
                      )}
                    </span>
                  ) : item.kind === "result" && item.result.type === "customer" ? (
                    <Avatar name={item.result.title} />
                  ) : (
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                        item.kind === "link" ? "bg-surface text-muted" : "bg-sky-50 text-sky-700"
                      }`}
                    >
                      {item.kind === "link" ? <ChevronRightIcon className="h-4 w-4" /> : <span className="text-[10px] font-bold">SWT</span>}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">
                      {item.kind === "link" ? item.title : item.result.title}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {item.kind === "link" ? item.subtitle : item.result.subtitle}
                    </span>
                  </span>
                  {item.kind === "result" && item.result.status && <StatusPill status={item.result.status} />}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-4 border-t border-line bg-surface/60 px-4 py-2 text-[11px] text-faint">
          <span>
            <kbd className="font-sans font-semibold">↑↓</kbd> to move
          </span>
          <span>
            <kbd className="font-sans font-semibold">Enter</kbd> to open
          </span>
          <span className="ms-auto">Ctrl K to toggle</span>
        </div>
      </div>
    </div>
  );
}
