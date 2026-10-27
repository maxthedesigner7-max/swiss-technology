import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { ClipboardIcon, SearchIcon } from "@/components/icons";
import {
  ACTIVITY_GROUPS,
  activityGroup,
  activityHref,
  activityLabel,
  activityStyle,
} from "@/lib/activity";
import { requirePermission } from "@/lib/auth";
import { containsText, prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Activity log — Admin" };

const RANGES = [
  { key: "7", label: "7 days" },
  { key: "30", label: "30 days" },
  { key: "90", label: "90 days" },
  { key: "all", label: "All time" },
];

const GROUP_FILTERS: Record<string, Prisma.ActivityEventWhereInput> = {
  order: { entityType: "order" },
  product: { entityType: "product", action: { startsWith: "product." } },
  stock: { action: { startsWith: "stock." } },
  customer: { entityType: "customer" },
  supplier: { entityType: "supplier" },
  purchase_order: { entityType: "purchase_order" },
  discount: { entityType: "discount" },
  admin_user: { entityType: "admin_user" },
  settings: { entityType: "settings" },
};

type SearchParams = {
  q?: string;
  group?: string;
  actor?: string;
  range?: string;
};

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePermission("activity");

  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const group = params.group ?? "";
  const actor = params.actor ?? "";
  const range = params.range ?? "30";

  const now = new Date();
  const since =
    range === "all"
      ? null
      : new Date(now.getTime() - Number(range === "7" ? 7 : range === "90" ? 90 : 30) * 86_400_000);

  const where: Prisma.ActivityEventWhereInput = {};
  if (since) where.createdAt = { gte: since };
  if (group && GROUP_FILTERS[group]) where.AND = [GROUP_FILTERS[group]];
  if (actor) where.actorName = actor;
  if (q) {
    where.OR = [
      { summary: containsText(q) },
      { actorName: containsText(q) },
      { actorEmail: containsText(q) },
      { action: containsText(q) },
    ];
  }

  const [events, total, actors, securityCount, todayCount] = await Promise.all([
    prisma.activityEvent.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.activityEvent.count({ where }),
    prisma.activityEvent.groupBy({
      by: ["actorName"],
      _count: { _all: true },
      orderBy: { _count: { actorName: "desc" } },
      take: 20,
    }),
    prisma.activityEvent.count({
      where: {
        ...where,
        OR: [{ entityType: "admin_user" }, { entityType: "settings" }],
      },
    }),
    prisma.activityEvent.count({
      where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },    }),
  ]);

  const hasFilters = Boolean(q || group || actor || range !== "30");

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-ink">
            <ClipboardIcon className="h-6 w-6 text-brand" />
            Activity log
          </h1>
          <p className="mt-1 text-sm text-muted">
            Everything that changed in the store and who changed it — orders, stock, products,
            customers, discounts, staff and settings.
          </p>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            { label: "Events in range", value: total },
            { label: "Logged today", value: todayCount },
            { label: "Staff & settings", value: securityCount },
            { label: "People involved", value: actors.length },
          ].map((tile) => (
            <div key={tile.label} className="card p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">{tile.label}</p>
              <p className="mt-1.5 text-xl font-bold text-ink">{tile.value}</p>
            </div>
          ))}
        </div>

        <form className="card mt-5 flex flex-wrap items-end gap-3 p-4" method="get">
          <div className="min-w-[220px] flex-1">
            <label className="label" htmlFor="activity-q">
              Search
            </label>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                id="activity-q"
                name="q"
                type="search"
                defaultValue={q}
                className="field pl-9"
                placeholder="Summary, person or action…"
              />
            </div>
          </div>
          <div className="w-48">
            <label className="label" htmlFor="activity-group">
              Area
            </label>
            <select id="activity-group" name="group" className="field" defaultValue={group}>
              <option value="">All areas</option>
              {ACTIVITY_GROUPS.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="w-48">
            <label className="label" htmlFor="activity-actor">
              Person
            </label>
            <select id="activity-actor" name="actor" className="field" defaultValue={actor}>
              <option value="">Everyone</option>
              {actors.map((option) => (
                <option key={option.actorName} value={option.actorName}>
                  {option.actorName} ({option._count._all})
                </option>
              ))}
            </select>
          </div>
          <div className="w-40">
            <label className="label" htmlFor="activity-range">
              Range
            </label>
            <select id="activity-range" name="range" className="field" defaultValue={range}>
              {RANGES.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary">
            Apply
          </button>
          {hasFilters && (
            <Link href="/admin/activity" className="btn btn-outline">
              Reset
            </Link>
          )}
        </form>

        {events.length === 0 ? (
          <div className="card mt-5 px-5 py-12 text-center">
            <p className="text-sm font-semibold text-ink">Nothing logged for those filters</p>
            <p className="mt-1 text-sm text-muted">
              Try a wider range, a different area, or clear the search.
            </p>
          </div>
        ) : (
          <div className="card mt-5 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface/70 text-left text-[11px] uppercase tracking-wider text-faint">
                    <th className="px-5 py-2.5 font-semibold">When</th>
                    <th className="px-4 py-2.5 font-semibold">Who</th>
                    <th className="px-4 py-2.5 font-semibold">What</th>
                    <th className="px-4 py-2.5 font-semibold">Details</th>
                    <th className="px-4 py-2.5 font-semibold">Record</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {events.map((event) => {
                    const href = activityHref(event.entityType, event.entityId, event.orderId);
                    const meta = safeMeta(event.meta);
                    return (
                      <tr key={event.id} className="align-top transition hover:bg-surface/50">
                        <td className="whitespace-nowrap px-5 py-3 text-xs text-muted">
                          {formatDateTime(event.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-xs font-semibold text-ink">{event.actorName}</p>
                          <p className="text-[11px] text-faint">{event.actorEmail}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`badge ${activityStyle(event.action)}`}>
                            {activityLabel(event.action)}
                          </span>
                          <p className="mt-1 text-[11px] text-faint">
                            {ACTIVITY_GROUPS.find((option) => option.key === activityGroup(event.action, event.entityType))?.label ?? event.entityType}
                          </p>
                        </td>
                        <td className="max-w-[420px] px-4 py-3">
                          <p className="text-xs leading-relaxed text-ink-soft">{event.summary}</p>
                          {meta && (
                            <details className="mt-1.5">
                              <summary className="cursor-pointer text-[11px] font-medium text-brand">
                                Show details
                              </summary>
                              <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg bg-surface px-3 py-2 text-[11px]">
                                {Object.entries(meta).map(([key, value]) => (
                                  <div key={key} className="contents">
                                    <dt className="text-faint">{key}</dt>
                                    <dd className="truncate font-mono text-ink-soft">
                                      {typeof value === "object" ? JSON.stringify(value) : String(value)}
                                    </dd>
                                  </div>
                                ))}
                              </dl>
                            </details>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {href ? (
                            <Link
                              href={href}
                              className="text-xs font-semibold text-brand hover:underline"
                            >
                              Open
                            </Link>
                          ) : (
                            <span className="text-xs text-faint">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {total > events.length && (
              <p className="border-t border-line px-5 py-3 text-xs text-faint">
                Showing the latest {events.length} of {total} events. Narrow the filters to see more.
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function safeMeta(raw: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return parsed && Object.keys(parsed).length > 0 ? parsed : null;
  } catch {
    return null;
  }
}
