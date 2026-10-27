"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckIcon, ChevronRightIcon, CloseIcon, ColumnsIcon, TrashIcon } from "@/components/icons";
import { saveListPreferences } from "@/lib/actions/preferences";
import type { SavedView } from "@/lib/list-views";

/**
 * Named filter sets for a list ("COD to collect", "Over 90 days", …).
 *
 * They are stored on the signed-in staff account, so they follow the user
 * between devices, with a copy in the browser for instant paint.
 */

function cacheKey(listKey: string) {
  return `swt_views:${listKey}`;
}

function cacheWrite(listKey: string, views: SavedView[]) {
  try {
    window.localStorage.setItem(cacheKey(listKey), JSON.stringify(views));
  } catch {
    /* ignore */
  }
}

export function SavedViews({
  listKey,
  basePath,
  params,
  initialViews = [],
}: {
  listKey: string;
  basePath: string;
  params: string;
  initialViews?: SavedView[];
}) {
  const [views, setViews] = useState<SavedView[]>(initialViews);
  const [open, setOpen] = useState(false);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const persist = (next: SavedView[]) => {
    setViews(next);
    cacheWrite(listKey, next);
    void saveListPreferences(listKey, { views: next });
  };

  const add = () => {
    if (!name.trim()) return;
    persist([
      ...views,
      {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        name: name.trim(),
        params: params.replace(/^\?/, ""),
      },
    ]);
    setName("");
    setNaming(false);
    setOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="btn btn-outline px-3 py-2 text-xs"
      >
        Views
        {views.length > 0 && (
          <span className="rounded-full bg-ink px-1.5 text-[10px] font-bold text-white">{views.length}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-72 overflow-hidden rounded-xl border border-line bg-white shadow-xl">
          <div className="border-b border-line px-3 py-2.5">
            <p className="text-xs font-semibold text-ink">Saved views</p>
            <p className="mt-0.5 text-[11px] text-faint">Saved to your staff account.</p>
          </div>

          {views.length === 0 ? (
            <p className="px-3 py-4 text-xs text-muted">
              No saved views yet. Filter the list, then save it here.
            </p>
          ) : (
            <ul className="max-h-64 overflow-y-auto">
              {views.map((view) => (
                <li key={view.id} className="flex items-center gap-1 border-b border-line last:border-0">
                  <Link
                    href={view.params ? `${basePath}?${view.params}` : basePath}
                    onClick={() => setOpen(false)}
                    className="flex flex-1 items-center gap-2 px-3 py-2 text-xs text-ink-soft transition hover:bg-surface hover:text-ink"
                  >
                    <ChevronRightIcon className="h-3 w-3 text-faint" />
                    <span className="truncate">{view.name}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => persist(views.filter((item) => item.id !== view.id))}
                    className="grid h-7 w-7 place-items-center text-faint transition hover:text-red-600"
                    title={`Delete “${view.name}”`}
                    aria-label={`Delete view ${view.name}`}
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-line bg-surface/60 px-3 py-2.5">
            {naming ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      add();
                    }
                  }}
                  placeholder="View name"
                  className="field h-8 py-1 text-xs"
                />
                <button type="button" onClick={add} className="btn btn-primary h-8 px-2.5 py-1 text-xs">
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNaming(false);
                    setName("");
                  }}
                  className="grid h-8 w-8 place-items-center text-faint hover:text-ink"
                  aria-label="Cancel"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setNaming(true)}
                className="text-xs font-semibold text-brand hover:underline"
              >
                Save the current filters as a view
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export type ColumnOption = { key: string; label: string };

/**
 * Show / hide columns of a table. The table cells carry `data-col`, so
 * toggling a column is a class change on the cells rather than a re-render of
 * the whole list. The choice is stored on the staff account.
 */
export function ColumnControl({
  listKey,
  tableId,
  columns,
  initialHidden = [],
}: {
  listKey: string;
  tableId: string;
  columns: ColumnOption[];
  initialHidden?: string[];
}) {
  const [hidden, setHidden] = useState<string[]>(initialHidden);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  // The table is server-rendered in a later streamed chunk, so it may not be in
  // the DOM when this effect first runs. Watch for it, apply the classes, then
  // stop watching.
  useEffect(() => {
    let observer: MutationObserver | null = null;

    const apply = () => {
      const table = document.getElementById(tableId);
      if (!table) {
        if (!observer) {
          observer = new MutationObserver(() => apply());
          observer.observe(document.body, { childList: true, subtree: true });
        }
        return;
      }
      observer?.disconnect();
      observer = null;
      table.querySelectorAll<HTMLElement>("[data-col]").forEach((cell) => {
        const key = cell.dataset.col;
        if (!key) return;
        cell.classList.toggle("hidden", hidden.includes(key));
      });
    };

    apply();
    return () => observer?.disconnect();
  }, [hidden, tableId]);

  const toggle = (key: string) => {
    const next = hidden.includes(key) ? hidden.filter((item) => item !== key) : [...hidden, key];
    setHidden(next);
    try {
      window.localStorage.setItem(`swt_columns:${listKey}`, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    void saveListPreferences(listKey, { hidden: next });
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="btn btn-outline px-3 py-2 text-xs"
      >
        <ColumnsIcon className="h-3.5 w-3.5" />
        Columns
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-white shadow-xl">
          <div className="border-b border-line px-3 py-2.5">
            <p className="text-xs font-semibold text-ink">Columns</p>
            <p className="mt-0.5 text-[11px] text-faint">Hide what you never look at.</p>
          </div>
          <ul className="py-1">
            {columns.map((column) => {
              const visible = !hidden.includes(column.key);
              return (
                <li key={column.key}>
                  <button
                    type="button"
                    onClick={() => toggle(column.key)}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-ink-soft transition hover:bg-surface"
                  >
                    <span
                      className={`grid h-4 w-4 place-items-center rounded border ${
                        visible ? "border-brand bg-brand text-white" : "border-line bg-white"
                      }`}
                    >
                      {visible && <CheckIcon className="h-3 w-3" />}
                    </span>
                    {column.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
