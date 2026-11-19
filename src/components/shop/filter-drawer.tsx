"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { CloseIcon, FilterIcon } from "@/components/icons";

/**
 * Phones and tablets: a "Filters" button that opens the filter panel as a
 * bottom sheet. Ticking options updates the results behind it (the sheet
 * stays open), and "Show N results" closes it.
 */
export function FilterDrawer({
  title,
  closeLabel,
  clearLabel,
  clearHref,
  showLabel,
  activeCount,
  children,
}: {
  title: string;
  closeLabel: string;
  clearLabel: string;
  clearHref: string;
  showLabel: string;
  activeCount: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-outline relative flex-1 sm:flex-none lg:hidden">
        <FilterIcon className="h-4 w-4" />
        {title}
        {activeCount > 0 && (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label={title}>
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="animate-sheet absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-white shadow-2xl">
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line" aria-hidden="true" />
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <p className="flex items-center gap-2 text-base font-bold text-ink">
                <FilterIcon className="h-4 w-4 text-brand" />
                {title}
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-ink"
                aria-label={closeLabel}
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5">{children}</div>
            <div className="grid grid-cols-[auto_1fr] items-center gap-3 border-t border-line px-5 py-3">
              <Link href={clearHref} scroll={false} prefetch={false} className="btn btn-outline">
                {clearLabel}
              </Link>
              <button type="button" onClick={() => setOpen(false)} className="btn btn-primary">
                {showLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
