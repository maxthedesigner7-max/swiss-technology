"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BellIcon, ChevronRightIcon } from "@/components/icons";

export type AdminNotification = {
  count: number;
  label: string;
  href: string;
};

/** The bell in the admin top bar: a count badge and a dropdown of things waiting on the team. */
export function AdminNotifications({ items }: { items: AdminNotification[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const total = items.reduce((sum, item) => sum + item.count, 0);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative grid h-9 w-9 place-items-center rounded-lg border border-line text-ink-soft transition hover:bg-surface"
        aria-label={total > 0 ? `Notifications, ${total} waiting` : "Notifications"}
        aria-expanded={open}
      >
        <BellIcon className="h-[18px] w-[18px]" />
        {total > 0 && (
          <span className="absolute -end-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {total}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute end-0 top-11 z-50 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-line bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-ink">Needs attention</p>
            {total > 0 && <span className="text-xs font-semibold text-brand">{total} waiting</span>}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted">You&apos;re all caught up.</p>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="group flex items-center gap-3 px-4 py-2.5 text-sm text-ink-soft transition hover:bg-surface"
                  >
                    <span className="grid h-7 min-w-7 place-items-center rounded-full bg-brand/10 px-1.5 text-xs font-bold text-brand">
                      {item.count}
                    </span>
                    <span className="min-w-0 flex-1">{item.label}</span>
                    <ChevronRightIcon className="h-4 w-4 text-faint transition group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
