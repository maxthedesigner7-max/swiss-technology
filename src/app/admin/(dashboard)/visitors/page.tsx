import type { Metadata } from "next";
import Link from "next/link";
import { AreaChart } from "@/components/admin/area-chart";
import { CATEGORY_COLORS, ShareBar } from "@/components/admin/ui-kit";
import { BagIcon, ClockIcon, EyeIcon, UsersIcon } from "@/components/icons";
import { requirePermission } from "@/lib/auth";
import { getVisitorStats, resolveVisitorRange, VISITOR_RANGES } from "@/lib/visitor-stats";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Visitors — Admin" };

const DEVICE_LABELS: Record<string, string> = { mobile: "Phone", tablet: "Tablet", desktop: "Computer" };
const LOCALE_LABELS: Record<string, string> = { en: "English site", ar: "Arabic site" };

function change(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}

function Delta({ value }: { value: number | null }) {
  if (value === null) return <p className="mt-2 text-xs font-semibold text-faint">No earlier data to compare</p>;
  const tone = value > 0 ? "text-emerald-600" : value < 0 ? "text-red-600" : "text-faint";
  return (
    <p className={`mt-2 text-xs font-semibold ${tone}`}>
      {value > 0 ? "+" : ""}
      {Math.round(value)}% vs previous period
    </p>
  );
}

function BarList({
  rows,
  empty,
  hrefFor,
}: {
  rows: { label: string; value: number; key?: string }[];
  empty: string;
  hrefFor?: (row: { label: string; key?: string }) => string;
}) {
  if (rows.length === 0) return <p className="py-6 text-center text-sm text-muted">{empty}</p>;
  const max = Math.max(...rows.map((row) => row.value));
  return (
    <ul className="space-y-1.5">
      {rows.map((row) => {
        const label = <span className="relative truncate">{row.label}</span>;
        return (
          <li key={row.key ?? row.label} className="relative flex items-center gap-3 overflow-hidden rounded-lg px-2.5 py-1.5 text-sm">
            <span
              aria-hidden="true"
              className="absolute inset-y-0 start-0 rounded-lg bg-brand/8"
              style={{ width: `${Math.max(4, (row.value / max) * 100)}%` }}
            />
            <span className="relative min-w-0 flex-1 truncate text-ink-soft">
              {hrefFor ? (
                <Link href={hrefFor(row)} target="_blank" className="hover:text-brand">
                  {label}
                </Link>
              ) : (
                label
              )}
            </span>
            <span className="relative font-semibold tabular-nums text-ink">{row.value.toLocaleString("en-AE")}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default async function AdminVisitorsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requirePermission("reports");
  const range = resolveVisitorRange((await searchParams).range);
  const stats = await getVisitorStats(range.days);

  const cards = [
    {
      label: "Visitors",
      value: stats.visitors.toLocaleString("en-AE"),
      hint: "Different people each day, added up",
      delta: change(stats.visitors, stats.previousVisitors),
      icon: UsersIcon,
    },
    {
      label: "Page views",
      value: stats.views.toLocaleString("en-AE"),
      hint: `${stats.pagesPerVisitor.toFixed(1)} pages per visitor`,
      delta: change(stats.views, stats.previousViews),
      icon: EyeIcon,
    },
    {
      label: "On the site now",
      value: stats.liveNow.toLocaleString("en-AE"),
      hint: "Active in the last 5 minutes",
      delta: undefined,
      icon: ClockIcon,
    },
    {
      label: "Orders per 100 visitors",
      value: stats.ordersPer100.toFixed(1),
      hint: `${stats.orders} order${stats.orders === 1 ? "" : "s"} · ${Math.round(stats.bounceRate * 100)}% left after one page`,
      delta: undefined,
      icon: BagIcon,
    },
  ];

  const segments = (rows: { label: string; value: number }[], labels: Record<string, string>) =>
    rows.map((row, index) => ({
      key: row.label,
      label: labels[row.label] ?? row.label,
      value: row.value,
      display: `${row.value.toLocaleString("en-AE")}`,
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    }));

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Visitors</h1>
            <p className="mt-1 text-sm text-muted">
              Who is visiting the shop, what they look at and where they come from. Staff and bots are not counted.
            </p>
          </div>
          <div className="flex flex-wrap gap-1 self-start rounded-xl border border-line bg-white p-1 sm:self-auto">
            {VISITOR_RANGES.map((entry) => {
              const active = entry.key === range.key;
              return (
                <Link
                  key={entry.key}
                  href={entry.key === "30" ? "/admin/visitors" : `/admin/visitors?range=${entry.key}`}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active ? "bg-ink text-white" : "text-muted hover:text-ink"
                  }`}
                >
                  {entry.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div key={card.label} className="card p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-faint">{card.label}</p>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/8 text-brand">
                  <card.icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold text-ink">{card.value}</p>
              <p className="mt-1 text-xs text-faint">{card.hint}</p>
              {card.delta !== undefined && <Delta value={card.delta} />}
            </div>
          ))}
        </div>

        {range.days > 1 && (
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Visitors per day</h2>
            <p className="mt-0.5 text-xs text-faint">UAE time · hover a day for page views</p>
            <div className="mt-4">
              <AreaChart
                format="count"
                ariaLabel="Visitors per day"
                points={stats.trend.map((day) => ({
                  label: day.label,
                  short: day.short,
                  value: day.visitors,
                  detail: `${day.views} page view${day.views === 1 ? "" : "s"}`,
                }))}
              />
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Where visitors come from</h2>
            <p className="mt-0.5 mb-4 text-xs text-faint">The site or app that sent each visit</p>
            <BarList rows={stats.sources} empty="No visits in this period yet." />
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Most viewed products</h2>
            <p className="mt-0.5 mb-4 text-xs text-faint">Product page views</p>
            <BarList
              rows={stats.products}
              empty="No product views in this period yet."
              hrefFor={(row) => `/products/${row.key ?? ""}`}
            />
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Top pages</h2>
            <p className="mt-0.5 mb-4 text-xs text-faint">Page views</p>
            <BarList rows={stats.pages} empty="No page views in this period yet." hrefFor={(row) => row.label} />
          </section>

          <section className="card space-y-6 p-5">
            <div>
              <h2 className="text-sm font-semibold text-ink">Devices</h2>
              <p className="mt-0.5 mb-4 text-xs text-faint">Visitors by device</p>
              <ShareBar segments={segments(stats.devices, DEVICE_LABELS)} emptyLabel="No visits in this period yet." />
            </div>
            <div className="border-t border-line pt-5">
              <h2 className="text-sm font-semibold text-ink">Language</h2>
              <p className="mt-0.5 mb-4 text-xs text-faint">Visitors by site language</p>
              <ShareBar segments={segments(stats.locales, LOCALE_LABELS)} emptyLabel="No visits in this period yet." />
            </div>
          </section>
        </div>

        <p className="text-xs leading-relaxed text-faint">
          Counted on our own server without cookies or third-party trackers. A visitor is recognised for one day only, so
          someone who comes back on three days counts as three visitors. Data older than about 13 months is removed.
        </p>
      </div>
    </>
  );
}
