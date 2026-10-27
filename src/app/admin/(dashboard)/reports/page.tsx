import type { Metadata } from "next";
import Link from "next/link";
import { AreaChart } from "@/components/admin/area-chart";
import {
  ArrowRightIcon,
  CreditCardIcon,
  DownloadIcon,
  PackageIcon,
  RotateCcwIcon,
  TagIcon,
  TrendingUpIcon,
  TruckIcon,
  WalletIcon,
} from "@/components/icons";
import { formatAED, formatDate } from "@/lib/format";
import { requirePermission } from "@/lib/auth";
import {
  getReportSnapshot,
  REPORT_RANGES,
  resolveReportWindow,
} from "@/lib/reporting";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Reports — Admin" };

type SearchParams = { range?: string; from?: string; to?: string };

const CATEGORY_BARS = [
  "bg-brand",
  "bg-emerald-500",
  "bg-sky-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-zinc-500",
  "bg-orange-500",
];

const EXPORT_DATASETS = [
  {
    dataset: "sales",
    label: "Sales lines",
    description: "Order-item detail with cost, profit and payment status",
  },
  {
    dataset: "products",
    label: "Product performance",
    description: "Units, revenue, margin and current stock by product",
  },
  {
    dataset: "categories",
    label: "Category summary",
    description: "Revenue, units and margin grouped by category",
  },
  {
    dataset: "customers",
    label: "Customer spend",
    description: "Order count, revenue and average order by buyer",
  },
  {
    dataset: "inventory",
    label: "Inventory & ageing",
    description: "Current stock, capital, retail value and age buckets",
  },
  {
    dataset: "returns",
    label: "Returns & refunds",
    description: "Reasons, refund value, units back and restock status",
  },
] as const;

function deltaClass(delta: number | null): string {
  if (delta === null) return "text-faint";
  return delta > 0 ? "text-emerald-600" : delta < 0 ? "text-red-600" : "text-faint";
}

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePermission("reports");
  const { range, from, to } = await searchParams;
  const period = resolveReportWindow(range, from, to);
  const report = await getReportSnapshot(period);

  const { metrics, customerSummary, paymentSummary, returnSummary, inventory, purchasing, trend } = report;
  const comparison = period.previousStart !== null;
  const exportHref = (dataset: string) =>
    `/api/admin/reports/export?dataset=${dataset}&${period.query}`;

  const cards = [
    {
      label: "Booked revenue",
      value: formatAED(metrics.revenue),
      hint: `${formatAED(metrics.itemRevenue)} item sales · ${formatAED(metrics.deliveryFees)} delivery`,
      delta: metrics.revenueDelta,
      icon: TagIcon,
    },
    {
      label: "Gross profit",
      value: formatAED(metrics.profit),
      hint: `${metrics.marginPct}% margin · ${formatAED(metrics.cogs)} cost of goods`,
      delta: metrics.profitDelta,
      icon: WalletIcon,
    },
    {
      label: "Booked orders",
      value: `${metrics.bookedOrders}`,
      hint: `${metrics.units} units · ${metrics.rangeOrders} orders in period`,
      delta: metrics.ordersDelta,
      icon: PackageIcon,
    },
    {
      label: "Average order",
      value: formatAED(metrics.aov),
      hint: `Booked revenue ÷ ${metrics.bookedOrders} order${metrics.bookedOrders === 1 ? "" : "s"}`,
      delta: metrics.aovDelta,
      icon: TrendingUpIcon,
    },
  ];

  const topProducts = report.productRows.slice(0, 10);
  const topCustomers = report.customerRows.slice(0, 8);
  const maxReason = Math.max(1, ...returnSummary.reasonRows.map((row) => row.count));
  const openReturns = returnSummary.statusRows
    .filter((row) => row.status === "requested" || row.status === "received")
    .reduce((sum, row) => sum + row.count, 0);

  const rangeSummary =
    period.key === "all"
      ? metrics.rangeOrders > 0
        ? `All time since ${formatDate(trend.start)}`
        : "All time"
      : period.dateLabel;

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="flex flex-col gap-4 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-ink">Reports & analytics</h1>
              <p className="mt-1 text-sm text-muted">
                {rangeSummary} · {metrics.rangeOrders} order{metrics.rangeOrders === 1 ? "" : "s"} in period ·{" "}
                {metrics.bookedOrders} booked.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1">
                {REPORT_RANGES.map((entry) => {
                  const active = entry.key === period.key;
                  return (
                    <Link
                      key={entry.key}
                      href={entry.key === "30" ? "/admin/reports" : `/admin/reports?range=${entry.key}`}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        active ? "bg-ink text-white" : "text-muted hover:text-ink"
                      }`}
                    >
                      {entry.label}
                    </Link>
                  );
                })}
              </div>

              <details className="relative">
                <summary
                  className={`flex cursor-pointer list-none items-center rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    period.key === "custom"
                      ? "border-ink bg-ink text-white"
                      : "border-line bg-white text-muted hover:text-ink"
                  }`}
                >
                  Custom
                </summary>
                <form
                  action="/admin/reports"
                  method="get"
                  className="absolute right-0 z-30 mt-2 w-72 rounded-2xl border border-line bg-white p-4 shadow-xl"
                >
                  <input type="hidden" name="range" value="custom" />
                  <p className="text-sm font-semibold text-ink">Custom date range</p>
                  <p className="mt-0.5 text-[11px] text-faint">Both dates are inclusive.</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div>
                      <label className="label text-xs" htmlFor="report-from">
                        From
                      </label>
                      <input
                        id="report-from"
                        name="from"
                        type="date"
                        defaultValue={period.fromInput}
                        className="field px-2 py-1.5 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="label text-xs" htmlFor="report-to">
                        To
                      </label>
                      <input
                        id="report-to"
                        name="to"
                        type="date"
                        defaultValue={period.toInput}
                        className="field px-2 py-1.5 text-xs"
                        required
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary mt-3 w-full">
                    Apply range
                  </button>
                </form>
              </details>

              <a href={exportHref("sales")} download className="btn btn-dark">
                <DownloadIcon className="h-4 w-4" />
                Export sales CSV
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
              {comparison && (
                <p className={`mt-2 text-xs font-semibold ${deltaClass(card.delta)}`}>
                  {card.delta === null
                    ? "No prior baseline"
                    : `${card.delta > 0 ? "▲" : card.delta < 0 ? "▼" : "•"} ${Math.abs(card.delta)}% vs previous period`}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
          <section className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">Revenue trend</h2>
                <p className="mt-0.5 text-xs text-faint">
                  {trend.granularityLabel} · confirmed and completed orders
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold uppercase tracking-wider text-faint">Booked revenue</p>
                <p className="mt-0.5 text-lg font-bold text-ink">{formatAED(metrics.revenue)}</p>
              </div>
            </div>

            <div className="mt-4">
              <AreaChart
                format="aed"
                ariaLabel={`Booked revenue, ${trend.granularityLabel.toLowerCase()}`}
                points={trend.buckets.map((bucket) => ({
                  label: bucket.label,
                  short: bucket.short,
                  value: bucket.revenue,
                  detail: `${bucket.orders} order${bucket.orders === 1 ? "" : "s"} · ${bucket.units} unit${bucket.units === 1 ? "" : "s"}`,
                }))}
              />
            </div>

            <div className="mt-4 grid gap-3 border-t border-line pt-4 text-xs sm:grid-cols-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Best period</p>
                <p className="mt-1 font-semibold text-ink">
                  {trend.bestBucket
                    ? `${trend.bestBucket.label} · ${formatAED(trend.bestBucket.revenue)}`
                    : "No booked revenue"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Average per day</p>
                <p className="mt-1 font-semibold text-ink">{formatAED(trend.averagePerDay)}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Previous period</p>
                <p className={`mt-1 font-semibold ${deltaClass(metrics.revenueDelta)}`}>
                  {!comparison
                    ? "No comparison for all time"
                    : metrics.revenueDelta === null
                      ? "No prior baseline"
                      : `${metrics.revenueDelta > 0 ? "▲" : metrics.revenueDelta < 0 ? "▼" : "•"} ${Math.abs(
                          metrics.revenueDelta,
                        )}%`}
                </p>
              </div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-ink">Payment mix</h2>
                <p className="mt-0.5 text-xs text-faint">Booked revenue by payment method</p>
              </div>
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/8 text-brand">
                <CreditCardIcon className="h-4 w-4" />
              </span>
            </div>

            <div className="space-y-4 p-5">
              {report.paymentRows.map((row) => (
                <div key={row.method}>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-ink-soft">{row.label}</p>
                      <p className="text-[11px] text-faint">{row.orders} booked order{row.orders === 1 ? "" : "s"}</p>
                    </div>
                    <p className="text-right text-xs text-muted">
                      <span className="font-semibold text-ink">{formatAED(row.revenue)}</span>
                      <span className="ml-1">{row.sharePct.toFixed(1)}%</span>
                    </p>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${row.sharePct}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-line bg-surface/50 px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">Outstanding collections</p>
                <p className="mt-0.5 text-xs text-muted">
                  {paymentSummary.outstandingOrders} booked order
                  {paymentSummary.outstandingOrders === 1 ? "" : "s"} unpaid or COD pending
                </p>
              </div>
              <p className="text-lg font-bold text-ink">{formatAED(paymentSummary.outstandingValue)}</p>
            </div>
          </section>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_1.65fr]">
          <section className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-ink">Revenue by category</h2>
                <p className="mt-0.5 text-xs text-faint">
                  {formatAED(metrics.itemRevenue)} item revenue · current category assignment
                </p>
              </div>
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/8 text-brand">
                <TagIcon className="h-4 w-4" />
              </span>
            </div>

            {report.categoryRows.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">No category sales in this period.</p>
            ) : (
              <div className="mt-5 space-y-4">
                {report.categoryRows.map((row, index) => (
                  <div key={row.key}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${CATEGORY_BARS[index % CATEGORY_BARS.length]}`} />
                        <p className="truncate text-sm font-medium text-ink-soft">{row.label}</p>
                      </div>
                      <p className="shrink-0 text-xs font-semibold text-ink">{formatAED(row.revenue)}</p>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface">
                      <div
                        className={`h-full rounded-full ${CATEGORY_BARS[index % CATEGORY_BARS.length]}`}
                        style={{ width: `${row.sharePct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-faint">
                      {row.units} unit{row.units === 1 ? "" : "s"} · {row.orders} order
                      {row.orders === 1 ? "" : "s"} · {row.marginPct}% margin · {row.sharePct.toFixed(1)}% of item
                      revenue
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-ink">Top products</h2>
                <p className="mt-0.5 text-xs text-faint">
                  {report.productRows.length} product{report.productRows.length === 1 ? "" : "s"} sold · top 10 by
                  revenue
                </p>
              </div>
              <Link
                href="/admin/products"
                className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                Products <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>

            {topProducts.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted">No product sales in this period.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface/50 text-left text-[10px] font-semibold uppercase tracking-wider text-faint">
                      <th className="px-5 py-3">Product</th>
                      <th className="px-3 py-3 text-right">Units</th>
                      <th className="px-3 py-3 text-right">Revenue</th>
                      <th className="px-3 py-3 text-right">Margin</th>
                      <th className="px-5 py-3 text-right">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {topProducts.map((row) => (
                      <tr key={row.key} className="transition hover:bg-surface/40">
                        <td className="px-5 py-3">
                          <div className="min-w-0">
                            {row.productId && row.exists ? (
                              <Link
                                href={`/admin/products/${row.productId}`}
                                className="block max-w-[18rem] truncate font-semibold text-ink transition hover:text-brand"
                              >
                                {row.name}
                              </Link>
                            ) : (
                              <p className="max-w-[18rem] truncate font-semibold text-ink">{row.name}</p>
                            )}
                            <p className="mt-0.5 truncate text-[11px] text-faint">
                              {row.brand} · {row.categoryName} · {row.orders} order
                              {row.orders === 1 ? "" : "s"}
                            </p>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-ink">{row.units}</td>
                        <td className="px-3 py-3 text-right font-semibold text-ink">{formatAED(row.revenue)}</td>
                        <td
                          className={`px-3 py-3 text-right font-semibold ${
                            row.marginPct < 0 ? "text-red-600" : "text-emerald-600"
                          }`}
                        >
                          {row.marginPct}%
                        </td>
                        <td className="px-5 py-3 text-right">
                          {row.stock === null ? (
                            <span className="text-faint">—</span>
                          ) : (
                            <span className={row.stock <= 1 ? "font-semibold text-amber-600" : "text-ink"}>
                              {row.stock}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-ink">Customer performance</h2>
                <p className="mt-0.5 text-xs text-faint">
                  Top 5 buyers = {customerSummary.topFiveSharePct}% of booked revenue
                </p>
              </div>
              <Link
                href="/admin/customers"
                className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                Customers <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-3 divide-x divide-line border-b border-line bg-surface/40">
              <div className="px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Buyers</p>
                <p className="mt-0.5 text-lg font-bold text-ink">{customerSummary.buyers}</p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Repeat in period</p>
                <p className="mt-0.5 text-lg font-bold text-ink">{customerSummary.repeatBuyers}</p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">New profiles</p>
                <p className="mt-0.5 text-lg font-bold text-ink">{customerSummary.newProfiles}</p>
              </div>
            </div>

            {topCustomers.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted">No customer orders in this period.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-[10px] font-semibold uppercase tracking-wider text-faint">
                      <th className="px-5 py-3">Customer</th>
                      <th className="px-3 py-3 text-right">Orders</th>
                      <th className="px-3 py-3 text-right">Revenue</th>
                      <th className="px-5 py-3 text-right">Avg order</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {topCustomers.map((row) => (
                      <tr key={row.key} className="transition hover:bg-surface/40">
                        <td className="px-5 py-3">
                          {row.customerId ? (
                            <Link
                              href={`/admin/customers/${row.customerId}`}
                              className="font-semibold text-ink transition hover:text-brand"
                            >
                              {row.name}
                            </Link>
                          ) : (
                            <p className="font-semibold text-ink">{row.name}</p>
                          )}
                          <p className="mt-0.5 max-w-[20rem] truncate text-[11px] text-faint">{row.email}</p>
                        </td>
                        <td className="px-3 py-3 text-right text-ink-soft">{row.orders}</td>
                        <td className="px-3 py-3 text-right font-semibold text-ink">{formatAED(row.revenue)}</td>
                        <td className="px-5 py-3 text-right text-ink-soft">{formatAED(row.aov)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="border-t border-line px-5 py-3 text-[11px] text-faint">
              Average buyer value {formatAED(customerSummary.averageValue)} · {customerSummary.guestOrders} guest
              order{customerSummary.guestOrders === 1 ? "" : "s"} · new profiles are counted by profile creation date.
            </div>
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-ink">Returns & refunds</h2>
                <p className="mt-0.5 text-xs text-faint">
                  {returnSummary.opened} return{returnSummary.opened === 1 ? "" : "s"} opened in period
                </p>
              </div>
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-50 text-violet-700">
                <RotateCcwIcon className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-surface p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Refund value</p>
                <p className="mt-1 text-lg font-bold text-ink">{formatAED(returnSummary.refundValue)}</p>
                <p className="text-[11px] text-faint">
                  {returnSummary.refunded} refunded return{returnSummary.refunded === 1 ? "" : "s"}
                </p>
              </div>
              <div className="rounded-xl bg-surface p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Units back</p>
                <p className="mt-1 text-lg font-bold text-ink">{returnSummary.units}</p>
                <p className="text-[11px] text-faint">{returnSummary.restockedUnits} restocked</p>
              </div>
              <div className="rounded-xl bg-surface p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Return rate</p>
                <p className="mt-1 text-lg font-bold text-ink">{returnSummary.returnRatePct}%</p>
                <p className="text-[11px] text-faint">of orders in period</p>
              </div>
              <div className="rounded-xl bg-surface p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Awaiting action</p>
                <p className="mt-1 text-lg font-bold text-ink">{openReturns}</p>
                <p className="text-[11px] text-faint">requested or received</p>
              </div>
            </div>

            {returnSummary.opened > 0 ? (
              <>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {returnSummary.statusRows
                    .filter((row) => row.count > 0)
                    .map((row) => (
                      <span key={row.status} className={`badge ${row.style}`}>
                        {row.label} {row.count}
                      </span>
                    ))}
                </div>

                <div className="mt-5 border-t border-line pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">Top reasons</p>
                  <div className="mt-3 space-y-2.5">
                    {returnSummary.reasonRows.slice(0, 4).map((row) => (
                      <div key={row.reason}>
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span className="truncate text-ink-soft">{row.reason}</span>
                          <span className="shrink-0 font-semibold text-ink">{row.count}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface">
                          <div
                            className="h-full rounded-full bg-violet-500"
                            style={{ width: `${Math.round((row.count / maxReason) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-5 border-t border-line pt-5 text-sm text-muted">
                No returns were opened during this period.
              </p>
            )}
          </section>
        </div>

        <section className="card overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-ink">Inventory & purchasing position</h2>
              <p className="mt-0.5 text-xs text-faint">
                Stock as of {formatDate(inventory.asOf)} · stock flow uses ledger movements in the selected period.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/admin/inventory"
                className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                Inventory <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/admin/purchase-orders"
                className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                Purchasing <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid gap-3 border-b border-line p-5 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl bg-surface p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Units on hand</p>
              <p className="mt-1 text-xl font-bold text-ink">{inventory.units}</p>
              <p className="text-[11px] text-faint">
                {inventory.listings} listing{inventory.listings === 1 ? "" : "s"} with stock
              </p>
            </div>
            <div className="rounded-xl bg-surface p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Capital tied up</p>
              <p className="mt-1 text-xl font-bold text-ink">{formatAED(inventory.capital)}</p>
              <p className="text-[11px] text-faint">units × current cost</p>
            </div>
            <div className="rounded-xl bg-surface p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Retail value</p>
              <p className="mt-1 text-xl font-bold text-ink">{formatAED(inventory.retail)}</p>
              <p className="text-[11px] text-faint">{formatAED(inventory.potential)} potential margin</p>
            </div>
            <div className="rounded-xl bg-surface p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">90+ day stock</p>
              <p className={`mt-1 text-xl font-bold ${inventory.agedUnits > 0 ? "text-red-600" : "text-ink"}`}>
                {inventory.agedUnits}
              </p>
              <p className="text-[11px] text-faint">{formatAED(inventory.agedCost)} sitting over 90 days</p>
            </div>
          </div>

          <div className="grid gap-6 p-5 xl:grid-cols-[1.35fr_1fr]">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-ink">Stock by category</h3>
                  <p className="mt-0.5 text-xs text-faint">Current balances and capital at cost</p>
                </div>
                <p className="text-xs text-faint">{inventory.soldOut} active listings out of stock</p>
              </div>

              {inventory.categoryRows.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted">No units currently in stock.</p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-line text-left text-[10px] font-semibold uppercase tracking-wider text-faint">
                        <th className="py-2 pr-3">Category</th>
                        <th className="px-3 py-2 text-right">Listings</th>
                        <th className="px-3 py-2 text-right">Units</th>
                        <th className="px-3 py-2 text-right">Cost</th>
                        <th className="pl-3 py-2 text-right">Retail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {inventory.categoryRows.map((row) => (
                        <tr key={row.key}>
                          <td className="py-2.5 pr-3">
                            <p className="font-medium text-ink">{row.label}</p>
                            {row.agedUnits > 0 && (
                              <p className="text-[10px] text-red-500">{row.agedUnits} aged 90+ days</p>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right text-muted">{row.listings}</td>
                          <td className="px-3 py-2.5 text-right font-semibold text-ink">{row.units}</td>
                          <td className="px-3 py-2.5 text-right text-ink-soft">{formatAED(row.cost)}</td>
                          <td className="pl-3 py-2.5 text-right text-ink-soft">{formatAED(row.retail)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-5 border-t border-line pt-4">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">Stock flow in period</h3>
                    <p className="mt-0.5 text-xs text-faint">Signed units from the inventory ledger</p>
                  </div>
                  <p className="text-[11px] text-faint">
                    {period.key === "all" ? "All recorded movements" : period.dateLabel}
                  </p>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {inventory.flowRows.map((row) => (
                    <div key={row.type} className="rounded-xl border border-line px-3 py-2">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-faint">
                        {row.label}
                      </p>
                      <p
                        className={`mt-1 text-sm font-bold ${
                          row.qty > 0 ? "text-emerald-600" : row.qty < 0 ? "text-ink-soft" : "text-faint"
                        }`}
                      >
                        {row.qty > 0 ? "+" : ""}
                        {row.qty}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">Stock ageing</h3>
                    <p className="mt-0.5 text-xs text-faint">Current batch age by units</p>
                  </div>
                  <p className="text-xs text-faint">{formatAED(inventory.capital)} total</p>
                </div>
                <div className="mt-3 space-y-3">
                  {inventory.ageRows.map((row) => {
                    const share = inventory.units > 0 ? Math.round((row.units / inventory.units) * 100) : 0;
                    return (
                      <div key={row.key}>
                        <div className="flex items-center justify-between gap-3">
                          <span className="flex items-center gap-2 text-xs font-medium text-ink-soft">
                            <span className={`h-2 w-2 rounded-full ${row.bar}`} />
                            {row.label}
                          </span>
                          <span className="text-[11px] text-muted">
                            <span className="font-semibold text-ink">{row.units}</span> units ·{" "}
                            {formatAED(row.cost)}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface">
                          <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${share}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-line p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-50 text-amber-700">
                      <TruckIcon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">Purchasing position</p>
                      <p className="text-[11px] text-faint">Open orders as of today</p>
                    </div>
                  </div>
                  <Link
                    href="/admin/purchase-orders"
                    className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    Open <ArrowRightIcon className="h-3 w-3" />
                  </Link>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-faint">Open POs</dt>
                    <dd className="mt-0.5 text-sm font-bold text-ink">{purchasing.openOrders}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-faint">Units on order</dt>
                    <dd className="mt-0.5 text-sm font-bold text-ink">{purchasing.openUnits}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-faint">Value on order</dt>
                    <dd className="mt-0.5 text-sm font-bold text-ink">{formatAED(purchasing.openValue)}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-faint">Due / overdue</dt>
                    <dd className={`mt-0.5 text-sm font-bold ${purchasing.overdue > 0 ? "text-red-600" : "text-ink"}`}>
                      {purchasing.overdue}
                    </dd>
                  </div>
                </dl>

                <p className="mt-3 border-t border-line pt-3 text-[11px] text-faint">
                  {purchasing.receivedOrders} completed PO
                  {purchasing.receivedOrders === 1 ? "" : "s"} in period · {formatAED(purchasing.receivedValue)}
                  {purchasing.nextExpectedAt
                    ? ` · next expected ${formatDate(purchasing.nextExpectedAt)}`
                    : " · no expected dates set"}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="downloads" className="card p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-ink">Download the data</h2>
              <p className="mt-0.5 text-xs text-faint">
                CSV files use {period.key === "all" ? "all time" : period.dateLabel}. Inventory is current stock.
              </p>
            </div>
            <span className="badge bg-surface text-muted ring-1 ring-line">Excel-ready UTF-8 CSV</span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {EXPORT_DATASETS.map((entry) => (
              <a
                key={entry.dataset}
                href={exportHref(entry.dataset)}
                download
                className="flex items-start gap-3 rounded-xl border border-line p-4 transition hover:border-brand/30 hover:bg-brand/5"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand/8 text-brand">
                  <DownloadIcon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                    {entry.label}
                    <span className="rounded-md bg-surface px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-faint">
                      CSV
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-faint">{entry.description}</span>
                </span>
              </a>
            ))}
          </div>
        </section>

        <p className="pb-2 text-[11px] leading-relaxed text-faint">
          Booked revenue includes confirmed and completed orders; pending, reserved and cancelled orders are
          excluded. Profit uses the cost snapshot on each order line. Categories use current product records, and
          inventory is a live stock position rather than a historical balance. All amounts are in AED and include
          VAT where applicable.
        </p>
      </div>
    </>
  );
}
