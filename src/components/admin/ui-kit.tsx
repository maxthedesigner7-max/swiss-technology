import Link from "next/link";
import { ChevronRightIcon } from "@/components/icons";
import { formatDelta } from "@/lib/format";

/*
 * Small presentational pieces shared by the admin pages. All server-safe
 * (no hooks), so they render in server components without shipping JS.
 */

/* ------------------------------------------------------------------ */
/* Avatar                                                              */
/* ------------------------------------------------------------------ */

const AVATAR_TONES = [
  "bg-sky-100 text-sky-800",
  "bg-emerald-100 text-emerald-800",
  "bg-violet-100 text-violet-800",
  "bg-amber-100 text-amber-800",
  "bg-rose-100 text-rose-800",
  "bg-teal-100 text-teal-800",
];

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2);
  return letters.toUpperCase();
}

/** Initials in a tone picked from the name, so the same customer always gets the same colour. */
export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const tone = AVATAR_TONES[hash % AVATAR_TONES.length];
  const dims = size === "sm" ? "h-7 w-7 text-[10px]" : "h-9 w-9 text-xs";
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-bold ${dims} ${tone}`}>
      {initials(name)}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Status pill                                                         */
/* ------------------------------------------------------------------ */

type Tone = "amber" | "sky" | "violet" | "emerald" | "zinc" | "red";

const TONE_CLASSES: Record<Tone, { pill: string; dot: string }> = {
  amber: { pill: "bg-amber-50 text-amber-800 ring-amber-200", dot: "bg-amber-500" },
  sky: { pill: "bg-sky-50 text-sky-800 ring-sky-200", dot: "bg-sky-500" },
  violet: { pill: "bg-violet-50 text-violet-800 ring-violet-200", dot: "bg-violet-500" },
  emerald: { pill: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500" },
  zinc: { pill: "bg-zinc-100 text-zinc-700 ring-zinc-200", dot: "bg-zinc-400" },
  red: { pill: "bg-red-50 text-red-800 ring-red-200", dot: "bg-red-500" },
};

const STATUS_TONES: Record<string, Tone> = {
  // order status
  pending: "amber",
  reserved: "violet",
  confirmed: "sky",
  completed: "emerald",
  cancelled: "zinc",
  // payment status
  unpaid: "amber",
  "cod-pending": "sky",
  paid: "emerald",
  "partially-refunded": "violet",
  refunded: "zinc",
  // fulfilment status
  unfulfilled: "amber",
  packed: "sky",
  shipped: "violet",
  delivered: "emerald",
  collected: "emerald",
  // product status
  active: "emerald",
  draft: "zinc",
  sold: "violet",
};

/** A rounded status label with a coloured dot; the text always carries the meaning. */
export function StatusPill({ status, label }: { status: string; label?: string }) {
  const tone = TONE_CLASSES[STATUS_TONES[status] ?? "zinc"];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${tone.pill}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {label ?? status}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Sparkline                                                           */
/* ------------------------------------------------------------------ */

/** A tiny trend line for stat cards. Colour comes from the text colour (`className`). */
export function Sparkline({ values, className = "text-brand" }: { values: number[]; className?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const step = 100 / (values.length - 1);
  const points = values.map((value, index) => `${(index * step).toFixed(2)},${(26 - (value / max) * 22).toFixed(2)}`);

  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" className={`h-7 w-20 ${className}`} aria-hidden="true">
      <polygon points={`0,28 ${points.join(" ")} 100,28`} fill="currentColor" opacity="0.1" />
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** "▲ 12%" style change badge. The arrow and sign carry the direction, not colour alone. */
export function DeltaBadge({ value }: { value: number | null }) {
  if (value === null) return null;
  const tone =
    value > 0 ? "bg-emerald-50 text-emerald-700" : value < 0 ? "bg-red-50 text-red-700" : "bg-zinc-100 text-zinc-600";
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${tone}`}>
      {formatDelta(value)}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Part-to-whole bar                                                   */
/* ------------------------------------------------------------------ */

/** Fixed categorical order (validated palette), assigned by category so colours never shift. */
export const CATEGORY_COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#7a5af5", "#00a3b4", "#b25b00", "#c2185b"];

export type ShareSegment = { key: string; label: string; value: number; display: string; color: string };

/**
 * One horizontal stacked bar with a labelled list beside it — part-to-whole at
 * a glance, with every value written out (no colour-only reading).
 */
export function ShareBar({ segments, emptyLabel }: { segments: ShareSegment[]; emptyLabel: string }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  if (total === 0) return <p className="py-6 text-center text-sm text-muted">{emptyLabel}</p>;
  const visible = segments.filter((segment) => segment.value > 0);

  return (
    <div>
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full" role="img" aria-label={visible.map((s) => `${s.label} ${Math.round((s.value / total) * 100)}%`).join(", ")}>
        {visible.map((segment) => (
          <span
            key={segment.key}
            className="h-full first:rounded-s-full last:rounded-e-full"
            style={{ width: `${(segment.value / total) * 100}%`, background: segment.color }}
            title={`${segment.label}: ${segment.display}`}
          />
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {visible
          .slice()
          .sort((a, b) => b.value - a.value)
          .map((segment) => (
            <li key={segment.key} className="flex items-center gap-2.5 text-sm">
              <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: segment.color }} />
              <span className="min-w-0 flex-1 truncate text-ink-soft">{segment.label}</span>
              <span className="font-semibold text-ink">{segment.display}</span>
              <span className="w-10 text-end text-xs text-muted">{Math.round((segment.value / total) * 100)}%</span>
            </li>
          ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pagination                                                          */
/* ------------------------------------------------------------------ */

export const PAGE_SIZE = 50;

/** Reads `?page=` safely (1-based). */
export function pageFrom(raw: string | undefined): number {
  const page = Math.floor(Number(raw));
  return Number.isFinite(page) && page > 1 ? page : 1;
}

/** "Showing 51–100 of 230" with previous/next and nearby page links. */
export function Pagination({
  page,
  total,
  pageSize = PAGE_SIZE,
  hrefFor,
}: {
  page: number;
  total: number;
  pageSize?: number;
  hrefFor: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  if (page > pages) {
    // An old link or a hand-edited URL can point past the last page.
    return (
      <p className="text-xs text-muted">
        Page {page} is past the end of these {total.toLocaleString("en-AE")} results.{" "}
        <Link href={hrefFor(1)} className="font-semibold text-brand hover:underline">
          Go to the first page
        </Link>
      </p>
    );
  }
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const nearby = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);

  const linkClass = "grid h-8 min-w-8 place-items-center rounded-lg px-2 text-xs font-semibold transition";
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
      <p className="text-xs text-muted">
        Showing <span className="font-semibold text-ink">{from.toLocaleString("en-AE")}</span>–
        <span className="font-semibold text-ink">{to.toLocaleString("en-AE")}</span> of{" "}
        <span className="font-semibold text-ink">{total.toLocaleString("en-AE")}</span>
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          {page > 1 && (
            <Link href={hrefFor(page - 1)} className={`${linkClass} border border-line bg-white text-ink-soft hover:border-faint`} aria-label="Previous page">
              <ChevronRightIcon className="h-4 w-4 rotate-180" />
            </Link>
          )}
          {nearby.map((n, index) => (
            <span key={n} className="flex items-center gap-1">
              {index > 0 && n - nearby[index - 1] > 1 && <span className="px-1 text-xs text-faint">…</span>}
              <Link
                href={hrefFor(n)}
                aria-current={n === page ? "page" : undefined}
                className={`${linkClass} ${n === page ? "bg-ink text-white" : "border border-line bg-white text-ink-soft hover:border-faint"}`}
              >
                {n}
              </Link>
            </span>
          ))}
          {page < pages && (
            <Link href={hrefFor(page + 1)} className={`${linkClass} border border-line bg-white text-ink-soft hover:border-faint`} aria-label="Next page">
              <ChevronRightIcon className="h-4 w-4" />
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
