"use client";

import Link from "next/link";
import { useId, useRef, useState, type ReactNode } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { ShelfGrid } from "@/components/store/shelf-grid";
import { useCopy } from "@/i18n/provider";
import type { ProductView } from "@/lib/queries";

export type ShelfTab = {
  key: string;
  label: string;
  /** Devices behind the tab, shown beside its name. */
  count: number;
  /** Where "see all" goes for this tab, and what it says. */
  href: string;
  cta: string;
};

/**
 * Category tabs over the home page's one product shelf ("All", "iPhone", …).
 * The first tab arrives drawn on the server (`first`); the others arrive as
 * plain product data (`rest`, one list per tab after the first) and are drawn
 * here when chosen. Sending finished cards for every tab made the page much
 * bigger to download, and only the chosen tab is ever on screen. Arrow keys,
 * Home and End move between tabs (ARIA tabs pattern), mirrored for Arabic.
 */
export function ShelfTabs({
  title,
  label,
  tabs,
  first,
  rest,
}: {
  title: string;
  label: string;
  tabs: ShelfTab[];
  first: ReactNode;
  rest: ProductView[][];
}) {
  const copy = useCopy();
  const id = useId();
  const [selected, setSelected] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  if (tabs.length === 0) return null;
  const current = tabs[selected] ?? tabs[0];

  const focusTab = (index: number) => {
    const next = (index + tabs.length) % tabs.length;
    setSelected(next);
    buttons.current[next]?.focus();
  };

  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <h2 className="store-title">{title}</h2>
        <Link
          prefetch={false}
          href={current.href}
          className="group hidden shrink-0 items-center gap-1 text-sm font-semibold text-brand hover:underline sm:inline-flex"
        >
          {current.cta}
          <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
        </Link>
      </div>

      <div
        role="tablist"
        aria-label={label}
        className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:mt-5 sm:flex-wrap sm:px-0"
        onKeyDown={(event) => {
          const forward = copy.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
          const back = copy.dir === "rtl" ? "ArrowRight" : "ArrowLeft";
          if (event.key === forward) focusTab(selected + 1);
          else if (event.key === back) focusTab(selected - 1);
          else if (event.key === "Home") focusTab(0);
          else if (event.key === "End") focusTab(tabs.length - 1);
          else return;
          event.preventDefault();
        }}
      >
        {tabs.map((tab, index) => {
          const on = index === selected;
          return (
            <button
              key={tab.key}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${index}`}
              aria-selected={on}
              aria-controls={`${id}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setSelected(index)}
              className={`shrink-0 rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors duration-200 active:scale-[0.97] sm:px-5 sm:text-sm ${
                on ? "border-ink bg-ink text-white" : "border-rule bg-white text-ink hover:border-ink"
              }`}
            >
              {tab.label}
              <span className={`ms-1.5 text-xs font-medium ${on ? "text-white/70" : "text-faint"}`}>{tab.count}</span>
            </button>
          );
        })}
      </div>

      <div
        key={current.key}
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${selected}`}
        className="anim-fade-up mt-4 sm:mt-6"
      >
        {selected === 0 ? first : <ShelfGrid copy={copy} products={rest[selected - 1] ?? []} />}
      </div>

      <Link prefetch={false} href={current.href} className="btn btn-outline mt-6 w-full sm:hidden">
        {current.cta}
      </Link>
    </>
  );
}
