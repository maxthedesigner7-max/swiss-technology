"use client";

import Link from "next/link";
import { startTransition, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { ProductCard } from "@/components/product-card";
import { Rail } from "@/components/store/rail";
import { useCopy } from "@/i18n/provider";
import type { ProductView } from "@/lib/queries";

export type Collection = { key: string; label: string; href: string; products: ProductView[] };

/**
 * Pill tabs over a product shelf ("Top Picks", "Best Deals", …). The page
 * arrives with only the chosen shelf: rendering every hidden shelf up front
 * doubled the home page's size and its start-up work on phones. The other
 * shelves are rendered quietly once the browser is idle, so switching stays
 * instant. (Their products are also in the category rows and the shop.)
 * Arrow keys move between tabs, per the ARIA tabs pattern.
 */
export function CollectionTabs({ collections }: { collections: Collection[] }) {
  const copy = useCopy();
  const t = copy.store;
  const id = useId();
  const [selected, setSelected] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const indicator = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  // Shelves rendered so far: the first one, then the others one per idle
  // moment (small pieces of work that never hold up a tap or a scroll).
  const [ready, setReady] = useState<ReadonlySet<number>>(() => new Set([0]));
  const markReady = (index: number) =>
    setReady((current) => (current.has(index) ? current : new Set(current).add(index)));

  useEffect(() => {
    const next = collections.findIndex((_, index) => !ready.has(index));
    if (next === -1) return;
    const render = () => startTransition(() => markReady(next));
    if (typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(render, { timeout: 4000 });
      return () => window.cancelIdleCallback(handle);
    }
    const handle = window.setTimeout(render, 1500);
    return () => window.clearTimeout(handle);
  }, [collections, ready]);

  const choose = (index: number) => {
    setSelected(index);
    markReady(index);
  };

  // Slide the dark pill under the chosen tab. The first placement doesn't animate.
  useLayoutEffect(() => {
    const pill = indicator.current;
    const list = pill?.parentElement;
    if (!pill || !list) return;
    const place = () => {
      const tab = tabs.current[selected];
      if (!tab) return;
      pill.style.width = `${tab.offsetWidth}px`;
      pill.style.height = `${tab.offsetHeight}px`;
      pill.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`;
    };
    if (!placed.current) {
      pill.style.transition = "none";
      place();
      void pill.offsetWidth;
      pill.style.transition = "";
      pill.style.opacity = "1";
      // From here the pill paints the active tab (before this, the tab has its own dark fill).
      list.dataset.pill = "on";
      placed.current = true;
    } else {
      place();
    }
    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => observer.disconnect();
  }, [selected]);

  if (collections.length === 0) return null;
  const current = collections[selected] ?? collections[0];

  const focusTab = (index: number) => {
    const next = (index + collections.length) % collections.length;
    choose(next);
    tabs.current[next]?.focus();
  };

  return (
    <section data-reveal className="container-page pt-8 sm:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label={t.tabsLabel}
          className="group/tabs no-scrollbar relative -mx-4 flex gap-2.5 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0"
          onKeyDown={(event) => {
            const forward = copy.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
            const back = copy.dir === "rtl" ? "ArrowRight" : "ArrowLeft";
            if (event.key === forward) focusTab(selected + 1);
            else if (event.key === back) focusTab(selected - 1);
            else if (event.key === "Home") focusTab(0);
            else if (event.key === "End") focusTab(collections.length - 1);
            else return;
            event.preventDefault();
          }}
        >
          <span
            ref={indicator}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 rounded-xl bg-ink opacity-0 shadow-[0_8px_20px_-8px_rgba(17,18,20,0.6)] transition-[transform,width,height] duration-[400ms] ease-[var(--ease-out)]"
          />
          {collections.map((collection, index) => {
            const on = index === selected;
            return (
              <button
                key={collection.key}
                ref={(element) => {
                  tabs.current[index] = element;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${index}`}
                aria-selected={on}
                aria-controls={`${id}-panel-${index}`}
                tabIndex={on ? 0 : -1}
                onClick={() => choose(index)}
                className={`relative z-10 shrink-0 rounded-xl border px-5 py-2.5 text-sm font-semibold transition-[color,border-color,box-shadow,scale] duration-300 ease-[var(--ease-out)] active:scale-[0.97] sm:px-6 sm:py-3 ${
                  on
                    ? "border-transparent bg-ink text-white delay-100 group-data-[pill=on]/tabs:bg-transparent"
                    : "border-black/20 text-ink shadow-[0_2px_8px_rgba(0,0,0,0.08)] hover:border-ink"
                }`}
              >
                {collection.label}
              </button>
            );
          })}
        </div>
        <Link prefetch={false} href={current.href} className="group hidden items-center gap-1 text-sm font-semibold text-brand hover:underline sm:inline-flex">
          {t.viewAll}
          <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
        </Link>
      </div>

      {collections.map((collection, index) => (
        <div
          key={collection.key}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          hidden={index !== selected}
          className="anim-fade-up mt-6"
        >
          {(index === selected || ready.has(index)) && (
            <Rail label={collection.label}>
              {collection.products.map((product, position) => (
                <ProductCard key={product.id} product={product} priority={index === 0 && position < 2} />
              ))}
            </Rail>
          )}
        </div>
      ))}
    </section>
  );
}
