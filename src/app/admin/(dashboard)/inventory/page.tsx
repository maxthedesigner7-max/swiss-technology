import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import Image from "@/components/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  BoxesIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TrendingUpIcon,
  TruckIcon,
  WalletIcon,
} from "@/components/icons";
import { adjustStock, receiveStock } from "@/lib/actions/inventory";
import { containsText, prisma } from "@/lib/db";
import { formatAED, formatDate, formatDateTime, parseJsonArray } from "@/lib/format";
import {
  AGE_BUCKETS,
  ageBucketFor,
  daysOnHand,
  STOCK_MOVEMENT_LABELS,
  STOCK_MOVEMENT_STYLES,
  STOCK_MOVEMENT_TYPES,
} from "@/lib/inventory";
import { getCategories } from "@/lib/categories";
import { categoryLabelIn } from "@/lib/category-list";
import { displaySerial } from "@/lib/unit-meta";
import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Inventory — Admin" };

const DAY_MS = 86_400_000;

const SORTS = {
  oldest: "Oldest first",
  newest: "Newest first",
  value: "Highest capital",
  stock: "Most units",
  margin: "Best margin",
} as const;

type SortKey = keyof typeof SORTS;

type SearchParams = {
  q?: string;
  category?: string;
  age?: string;
  sort?: string;
  all?: string;
  movement?: string;
  ok?: string;
  error?: string;
  product?: string;
};

const OK_MESSAGES: Record<string, (product?: string) => string> = {
  intake: (product) =>
    `Stock received${product ? ` for ${product}` : ""} — stock, cost and the ledger are updated.`,
  adjustment: (product) =>
    `Stock adjusted${product ? ` for ${product}` : ""} — the change is recorded on the ledger.`,
};

const ERROR_MESSAGES: Record<string, string> = {
  quantity: "Enter a quantity between 1 and 500.",
  cost: "Unit cost can't be negative.",
  product: "That product could not be found.",
  delta: "Enter a non-zero adjustment.",
  reason: "Add a short reason for the adjustment.",
  "below-zero": "That adjustment would take stock below zero.",
};

export default async function AdminInventoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePermission("inventory");
  const categories = await getCategories();
  const categoryLabel = (key: string) => categoryLabelIn(categories, key);
  const { q, category, age, sort, all, movement, ok, error, product: productParam } = await searchParams;

  const includeSoldOut = all === "1";
  const activeSort: SortKey = sort && SORTS[sort as SortKey] ? (sort as SortKey) : "oldest";
  const activeMovement = movement && STOCK_MOVEMENT_TYPES.includes(movement as (typeof STOCK_MOVEMENT_TYPES)[number])
    ? movement
    : "";

  const where: Prisma.ProductWhereInput = {};
  if (!includeSoldOut) where.stock = { gt: 0 };
  if (category && categories.some((entry) => entry.key === category)) where.category = category;
  if (q) {
    where.OR = [{ name: containsText(q) }, { brand: containsText(q) }, { slug: containsText(q) }];
  }

  if (age && AGE_BUCKETS.some((bucket) => bucket.key === age)) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysAgo = (days: number) => new Date(today.getTime() - days * DAY_MS);
    if (age === "0-30") where.stockedAt = { gte: daysAgo(30) };
    else if (age === "31-60") {
      where.stockedAt = { gte: daysAgo(60), lt: daysAgo(30) };
    } else if (age === "61-90") {
      where.stockedAt = { gte: daysAgo(90), lt: daysAgo(60) };
    } else {
      where.stockedAt = { lt: daysAgo(90) };
    }
  }

  const [products, formProducts, movements, lastMovementGroups, stockedProducts] = await Promise.all([
    prisma.product.findMany({ where, orderBy: { stockedAt: "asc" }, take: 200 }),
    prisma.product.findMany({
      select: { id: true, name: true, stock: true, status: true },
      orderBy: { name: "asc" },
      take: 200,
    }),
    prisma.stockMovement.findMany({
      where: activeMovement
        ? { type: activeMovement as (typeof STOCK_MOVEMENT_TYPES)[number] }
        : {},
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.stockMovement.groupBy({ by: ["productId"], _max: { createdAt: true } }),
    prisma.product.findMany({
      where: { stock: { gt: 0 } },
      select: { id: true, stock: true, costPrice: true, price: true, stockedAt: true },
    }),
  ]);

  const lastMovementById = new Map(lastMovementGroups.map((row) => [row.productId ?? "", row._max.createdAt]));

  const rows = products.map((entry) => {
    const days = daysOnHand(entry.stockedAt);
    const bucket = ageBucketFor(days);
    const tied = entry.stock * entry.costPrice;
    const marginPct =
      entry.costPrice > 0 && entry.price > 0
        ? Math.round(((entry.price - entry.costPrice) / entry.price) * 100)
        : null;
    return {
      product: entry,
      days,
      bucket,
      tied,
      marginPct,
      lastMovement: lastMovementById.get(entry.id) ?? null,
    };
  });

  rows.sort((a, b) => {
    if (activeSort === "newest") return a.days - b.days;
    if (activeSort === "value") return b.tied - a.tied || b.days - a.days;
    if (activeSort === "stock") return b.product.stock - a.product.stock || b.days - a.days;
    if (activeSort === "margin") {
      return (b.marginPct ?? -1) - (a.marginPct ?? -1) || b.tied - a.tied;
    }
    return b.days - a.days || b.tied - a.tied;
  });

  const units = stockedProducts.reduce((sum, entry) => sum + entry.stock, 0);
  const capital = stockedProducts.reduce((sum, entry) => sum + entry.stock * entry.costPrice, 0);
  const retail = stockedProducts.reduce((sum, entry) => sum + entry.stock * entry.price, 0);
  const potential = retail - capital;

  const ageRows = AGE_BUCKETS.map((bucket) => ({
    ...bucket,
    units: 0,
    cost: 0,
    retail: 0,
  }));
  for (const entry of stockedProducts) {
    const bucket = ageBucketFor(daysOnHand(entry.stockedAt));
    const target = ageRows.find((row) => row.key === bucket.key);
    if (!target) continue;
    target.units += entry.stock;
    target.cost += entry.stock * entry.costPrice;
    target.retail += entry.stock * entry.price;
  }
  const stale = ageRows[ageRows.length - 1];

  const tiles = [
    {
      label: "Units on hand",
      value: `${units}`,
      hint: `${stockedProducts.length} listing${stockedProducts.length === 1 ? "" : "s"} with stock`,
    },
    {
      label: "Capital tied up",
      value: formatAED(capital),
      hint: "units × cost price",
    },
    {
      label: "Retail value",
      value: formatAED(retail),
      hint: `potential margin ${formatAED(potential)}`,
    },
    {
      label: "90+ day stock",
      value: `${stale.units}`,
      hint: `${formatAED(stale.cost)} sitting over 90 days`,
      tone: stale.units > 0 ? "text-red-600" : "text-ink",
    },
  ];

  const filtering = Boolean(q || category || age || sort || includeSoldOut || activeMovement);

  function hrefFor(overrides: Record<string, string | undefined>) {
    const params = new URLSearchParams();
    const merged = {
      q,
      category,
      age,
      sort: activeSort === "oldest" ? undefined : activeSort,
      all: includeSoldOut ? "1" : undefined,
      movement: activeMovement || undefined,
      ...overrides,
    };
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
    }
    return params.toString() ? `/admin/inventory?${params}` : "/admin/inventory";
  }

  const okMessage = ok ? OK_MESSAGES[ok]?.(productParam) : null;
  const errorMessage = error ? ERROR_MESSAGES[error] ?? "Something went wrong. Please try again." : null;

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Inventory</h1>
            <p className="mt-1 text-sm text-muted">
              {units} unit{units === 1 ? "" : "s"} on hand · {formatAED(capital)} tied up · {formatAED(retail)} at
              retail{stale.units > 0 ? ` · ${stale.units} unit${stale.units === 1 ? "" : "s"} aged 90+ days` : ""}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge bg-surface text-muted ring-1 ring-line">
              <BoxesIcon className="mr-1 h-3.5 w-3.5" />
              Asset view
            </span>
            <Link href="/admin/purchase-orders" className="btn btn-outline">
              <TruckIcon className="h-4 w-4" />
              Purchase orders
            </Link>
            <a href="#ledger" className="btn btn-outline">
              Stock ledger
            </a>
          </div>
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {okMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {okMessage}
          </div>
        )}
        {errorMessage && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.label} className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-faint">{tile.label}</p>
              <p className={`mt-2 text-2xl font-bold ${tile.tone ?? "text-ink"}`}>{tile.value}</p>
              <p className="mt-1 text-xs text-faint">{tile.hint}</p>
            </div>
          ))}
        </div>

        <section className="card p-5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-ink">Stock ageing</h2>
              <p className="mt-0.5 text-xs text-faint">
                How long the current batch has been on hand — the older it is, the more cash it is holding.
              </p>
            </div>
            <p className="text-xs text-muted">
              {formatAED(capital)} tied up · {formatAED(potential)} upside at retail
            </p>
          </div>

          <div className="mt-4 space-y-3.5">
            {ageRows.map((row) => {
              const share = units > 0 ? Math.round((row.units / units) * 100) : 0;
              return (
                <div key={row.key}>
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={hrefFor({ age: age === row.key ? undefined : row.key })}
                      className={`flex items-center gap-2 text-sm transition hover:text-brand ${
                        age === row.key ? "font-semibold text-brand" : "font-medium text-ink-soft"
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${row.bar}`} />
                      {row.label}
                      <span className="text-xs font-normal text-faint">{row.short}</span>
                    </Link>
                    <p className="text-right text-xs text-muted">
                      <span className="font-semibold text-ink">{row.units}</span> unit{row.units === 1 ? "" : "s"} ·{" "}
                      {formatAED(row.cost)} cost
                      <span className="hidden sm:inline"> · {formatAED(row.retail)} retail</span>
                    </p>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface">
                    <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${share}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="grid gap-5 xl:grid-cols-2">
          <details className="card overflow-hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
              <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                <PlusIcon className="h-4 w-4 text-brand" />
                Receive stock
              </span>
              <span className="text-xs text-faint">new batch · updates cost</span>
            </summary>
            <form action={receiveStock} className="grid gap-4 border-t border-line p-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="receive-product">
                  Device
                </label>
                <select id="receive-product" name="productId" className="field" required defaultValue="">
                  <option value="" disabled>
                    Choose a device…
                  </option>
                  {formProducts.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name} — {entry.stock} on hand
                      {entry.status === "sold" ? " (sold out)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="receive-qty">
                  Units received
                </label>
                <input
                  id="receive-qty"
                  name="qty"
                  type="number"
                  min={1}
                  max={500}
                  step={1}
                  defaultValue={1}
                  className="field"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="receive-cost">
                  Unit cost (AED) <span className="font-normal text-faint">optional</span>
                </label>
                <input
                  id="receive-cost"
                  name="unitCost"
                  type="number"
                  min={0}
                  step={1}
                  className="field"
                  placeholder="Defaults to the current cost"
                />
              </div>
              <div>
                <label className="label" htmlFor="receive-supplier">
                  Supplier / reference <span className="font-normal text-faint">optional</span>
                </label>
                <input id="receive-supplier" name="supplier" className="field" placeholder="Trade-in, Gulf Devices…" />
              </div>
              <div>
                <label className="label" htmlFor="receive-note">
                  Note <span className="font-normal text-faint">optional</span>
                </label>
                <input id="receive-note" name="note" className="field" placeholder="Battery health, invoice no.…" />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="receive-serials">
                  Serials / IMEIs <span className="font-normal text-faint">one per line, optional</span>
                </label>
                <textarea
                  id="receive-serials"
                  name="serials"
                  rows={3}
                  className="field font-mono text-xs"
                  placeholder={"356938035643809\n356938035643810"}
                />
                <p className="mt-1.5 text-[11px] text-faint">
                  For a product that tracks its devices, each serial becomes a device record. Leave a line
                  blank to add the IMEI later.
                </p>
              </div>
              <div className="flex items-center gap-3 sm:col-span-2">
                <button type="submit" className="btn btn-primary">
                  <PlusIcon className="h-4 w-4" />
                  Receive stock
                </button>
                <p className="text-xs text-faint">
                  Cost becomes the weighted average. A sold-out listing becomes active again.
                </p>
              </div>
            </form>
          </details>

          <details className="card overflow-hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
              <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                <TrendingUpIcon className="h-4 w-4 text-amber-600" />
                Adjust stock
              </span>
              <span className="text-xs text-faint">damage · count fix · found stock</span>
            </summary>
            <form action={adjustStock} className="grid gap-4 border-t border-line p-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="adjust-product">
                  Device
                </label>
                <select id="adjust-product" name="productId" className="field" required defaultValue="">
                  <option value="" disabled>
                    Choose a device…
                  </option>
                  {formProducts.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name} — {entry.stock} on hand{entry.status === "sold" ? " (sold out)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="adjust-delta">
                  Change
                </label>
                <input
                  id="adjust-delta"
                  name="delta"
                  type="number"
                  step={1}
                  className="field"
                  placeholder="-1 removes, +1 adds"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="adjust-reason">
                  Reason
                </label>
                <input
                  id="adjust-reason"
                  name="reason"
                  className="field"
                  placeholder="Screen cracked in store…"
                  maxLength={200}
                  required
                />
              </div>
              <div className="flex items-center gap-3 sm:col-span-2">
                <button type="submit" className="btn btn-dark">
                  Adjust stock
                </button>
                <p className="text-xs text-faint">
                  A reason is required and every adjustment stays on the ledger.
                </p>
              </div>
            </form>
          </details>
        </div>

        <form
          action="/admin/inventory"
          className="card flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center"
        >
          <div className="relative min-w-[220px] flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search by name, brand or slug…"
              className="field pl-9"
            />
          </div>
          <select name="category" defaultValue={category ?? ""} className="field sm:w-44" aria-label="Filter by category">
            <option value="">All categories</option>
            {categories.map((entry) => (
              <option key={entry.key} value={entry.key}>
                {entry.name}
              </option>
            ))}
          </select>
          <select name="age" defaultValue={age ?? ""} className="field sm:w-40" aria-label="Filter by age">
            <option value="">All ages</option>
            {AGE_BUCKETS.map((bucket) => (
              <option key={bucket.key} value={bucket.key}>
                {bucket.label}
              </option>
            ))}
          </select>
          <select name="sort" defaultValue={activeSort} className="field sm:w-44" aria-label="Sort stock">
            {Object.entries(SORTS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-xs font-medium text-ink-soft">
            <input type="checkbox" name="all" value="1" defaultChecked={includeSoldOut} className="h-4 w-4 accent-[#f10e0e]" />
            Include sold out
          </label>
          <div className="flex gap-2">
            <button type="submit" className="btn btn-dark">
              Apply
            </button>
            {filtering && (
              <Link href="/admin/inventory" className="btn btn-outline">
                Reset
              </Link>
            )}
          </div>
        </form>

        <div className="card overflow-hidden">
          {rows.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <BoxesIcon className="mx-auto h-8 w-8 text-faint" />
              <p className="mt-3 text-sm font-semibold text-ink">No stock matches this view</p>
              <p className="mt-1 text-sm text-muted">
                {filtering ? "Try a different filter or search." : "Receive stock or add a product to get started."}
              </p>
              {filtering && (
                <Link href="/admin/inventory" className="btn btn-outline mt-5">
                  Clear filters
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface/70 text-left text-[11px] uppercase tracking-wider text-faint">
                    <th className="px-5 py-3 font-semibold">Device</th>
                    <th className="px-4 py-3 font-semibold">On hand</th>
                    <th className="px-4 py-3 font-semibold">Cost / unit</th>
                    <th className="px-4 py-3 font-semibold">Price / margin</th>
                    <th className="px-4 py-3 font-semibold">Age</th>
                    <th className="px-4 py-3 font-semibold">Tied up</th>
                    <th className="px-4 py-3 font-semibold">Last movement</th>
                    <th className="px-4 py-3 text-right font-semibold">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map(({ product: entry, days, bucket, tied, marginPct, lastMovement }) => {
                    const image = parseJsonArray(entry.images)[0];
                    return (
                      <tr key={entry.id} className="align-middle transition hover:bg-surface/50">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                              {image ? (
                                <Image src={image} alt="" fill sizes="44px" className="object-cover" />
                              ) : (
                                <span className="grid h-full place-items-center text-[10px] text-faint">—</span>
                              )}
                            </span>
                            <div className="min-w-0">
                              <Link
                                href={`/admin/products/${entry.id}`}
                                className="truncate font-semibold text-ink transition hover:text-brand"
                              >
                                {entry.name}
                              </Link>
                              <p className="truncate text-xs text-faint">
                                {categoryLabel(entry.category)} · {entry.brand} · {entry.condition}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                            {entry.stock} unit{entry.stock === 1 ? "" : "s"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted">
                          {entry.costPrice > 0 ? formatAED(entry.costPrice) : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-ink">{formatAED(entry.price)}</span>
                          <p
                            className={`text-[11px] font-medium ${
                              marginPct === null
                                ? "text-faint"
                                : marginPct < 0
                                  ? "text-red-600"
                                  : marginPct < 15
                                    ? "text-amber-600"
                                    : "text-emerald-600"
                            }`}
                          >
                            {marginPct === null ? "no cost set" : `${marginPct}% margin`}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`badge ${bucket.tone}`}>{days === 0 ? "Today" : `${days} days`}</span>
                          <p className="mt-0.5 text-[11px] text-faint">
                            {bucket.short} · since {formatDate(entry.stockedAt)}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-ink">{formatAED(tied)}</span>
                          <p className="text-[11px] text-faint">
                            {entry.costPrice > 0 ? `${entry.stock} × ${formatAED(entry.costPrice)}` : "cost not set"}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-muted">
                          {lastMovement ? formatDate(lastMovement) : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/admin/products/${entry.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink-soft transition hover:border-faint hover:text-ink"
                            >
                              <PencilIcon className="h-3 w-3" /> Edit
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <section id="ledger" className="card overflow-hidden scroll-mt-6">
          <div className="flex flex-col gap-1 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-ink">Stock ledger</h2>
              <p className="mt-0.5 text-xs text-faint">
                Every unit in and out, with who did it and why. Last 40 movements.
              </p>
            </div>
            <p className="text-xs text-muted">
              <WalletIcon className="mr-1 inline h-3.5 w-3.5" />
              {formatAED(capital)} on hand
            </p>
          </div>

          <div className="flex flex-wrap gap-1 border-b border-line bg-white px-5 py-3">
            <Link
              href={hrefFor({ movement: undefined })}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                !activeMovement ? "bg-ink text-white" : "text-muted hover:text-ink"
              }`}
            >
              All
            </Link>
            {STOCK_MOVEMENT_TYPES.map((type) => (
              <Link
                key={type}
                href={hrefFor({ movement: type })}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeMovement === type ? "bg-ink text-white" : "text-muted hover:text-ink"
                }`}
              >
                {STOCK_MOVEMENT_LABELS[type]}
              </Link>
            ))}
          </div>

          {movements.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">
              No movements yet — receive stock to start the ledger.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface/70 text-left text-[11px] uppercase tracking-wider text-faint">
                    <th className="px-5 py-3 font-semibold">When</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Device</th>
                    <th className="px-4 py-3 font-semibold">Change</th>
                    <th className="px-4 py-3 font-semibold">Serial</th>
                    <th className="px-4 py-3 font-semibold">Unit cost</th>
                    <th className="px-4 py-3 font-semibold">Reference / note</th>
                    <th className="px-4 py-3 font-semibold">By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {movements.map((entry) => (
                    <tr key={entry.id} className="align-middle transition hover:bg-surface/50">
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-muted">
                        {formatDateTime(entry.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`badge ${
                            STOCK_MOVEMENT_STYLES[entry.type] ?? "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200"
                          }`}
                        >
                          {STOCK_MOVEMENT_LABELS[entry.type as (typeof STOCK_MOVEMENT_TYPES)[number]] ?? entry.type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {entry.productId ? (
                          <Link
                            href={`/admin/products/${entry.productId}`}
                            className="font-medium text-ink transition hover:text-brand"
                          >
                            {entry.productName}
                          </Link>
                        ) : (
                          <span className="text-ink-soft">
                            {entry.productName} <span className="text-xs text-faint">(deleted)</span>
                          </span>
                        )}
                      </td>
                      <td
                        className={`px-4 py-3 font-semibold ${
                          entry.qty >= 0 ? "text-emerald-600" : "text-red-600"
                        }`}
                      >
                        {entry.qty > 0 ? "+" : ""}
                        {entry.qty}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-muted">
                        {entry.unitSerial ? displaySerial(entry.unitSerial) : "—"}
                      </td>
                      <td className="px-4 py-3 text-muted">
                        {entry.unitCost > 0 ? formatAED(entry.unitCost) : "—"}
                      </td>
                      <td className="max-w-[280px] px-4 py-3">
                        <p className="truncate text-xs text-ink-soft">{entry.reference ?? "—"}</p>
                        {entry.note && <p className="truncate text-[11px] text-faint">{entry.note}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">
                        {entry.actorName ?? "System"}
                        {entry.actorName && <p className="text-[11px] text-faint">staff</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-5 py-4 text-xs text-muted">
          <p>
            Tip: the ledger is append-only. Use <span className="font-semibold text-ink">adjustments</span> for
            corrections instead of editing history.
          </p>
          <Link href="/admin/products" className="inline-flex items-center gap-1 font-semibold text-ink-soft hover:text-brand">
            Manage products <ArrowRightIcon className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </>
  );
}
