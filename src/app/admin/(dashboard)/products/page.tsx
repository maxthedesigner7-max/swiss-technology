import type { Metadata } from "next";
import Image from "@/components/image";
import Link from "next/link";
import { BulkSelectAll } from "@/components/admin/bulk-select-all";
import { ConfirmButton } from "@/components/admin/form-controls";
import { ColumnControl, SavedViews } from "@/components/admin/list-views";
import { PAGE_SIZE, Pagination, pageFrom } from "@/components/admin/ui-kit";
import {
  DownloadIcon,
  ExternalLinkIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/icons";
import {
  bulkUpdateProducts,
  deleteProduct,
  duplicateProduct,
  setProductStatus,
} from "@/lib/actions/products";
import { containsText, prisma } from "@/lib/db";
import { getActiveSession } from "@/lib/auth";
import { getUserPreferences } from "@/lib/preferences";
import { formatAED, parseJsonArray } from "@/lib/format";
import { ageBucketFor, daysOnHand } from "@/lib/inventory";
import { getCategories } from "@/lib/categories";
import { categoryLabelIn } from "@/lib/category-list";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Products — Admin" };

const STATUS_TABS = [
  { key: "", label: "All" },
  { key: "active", label: "Active" },
  { key: "draft", label: "Draft" },
  { key: "sold", label: "Sold" },
];

const SORTS: Record<string, { label: string; orderBy: Record<string, string> }> = {
  newest: { label: "Recently updated", orderBy: { updatedAt: "desc" } },
  "price-desc": { label: "Price: high to low", orderBy: { price: "desc" } },
  "price-asc": { label: "Price: low to high", orderBy: { price: "asc" } },
  "stock-asc": { label: "Stock: low first", orderBy: { stock: "asc" } },
  name: { label: "Name A–Z", orderBy: { name: "asc" } },
};

type SearchParams = { q?: string; status?: string; category?: string; sort?: string; bulk?: string; stock?: string; page?: string };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { q, status, category, sort, bulk } = await searchParams;
  const categories = await getCategories();
  const categoryLabel = (key: string) => categoryLabelIn(categories, key);
  const page = pageFrom((await searchParams).page);
  // `stock=out` (linked from the dashboard) narrows the list to items with nothing left.
  const stock = (await searchParams).stock === "out" ? "out" : undefined;
  const activeSort = sort && SORTS[sort] ? sort : "newest";
  const user = await getActiveSession();
  const prefs = user ? await getUserPreferences(user.id) : {};

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (category) where.category = category;
  if (stock) where.stock = 0;
  if (q) {
    where.OR = [{ name: containsText(q) }, { brand: containsText(q) }, { slug: containsText(q) }];
  }

  const [products, counts, stockSum, matching] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: SORTS[activeSort].orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.product.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.product.aggregate({ _sum: { stock: true } }),
    prisma.product.count({ where }),
  ]);

  const total = counts.reduce((sum, row) => sum + row._count._all, 0);
  const countFor = (key: string) =>
    key ? (counts.find((row) => row.status === key)?._count._all ?? 0) : total;
  const filtering = Boolean(q || category || status || sort || stock);

  function hrefFor(overrides: Record<string, string | undefined>) {
    const params = new URLSearchParams();
    const merged = { q, status, category, stock, sort: activeSort === "newest" ? undefined : activeSort, ...overrides };
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
    }
    return params.toString() ? `/admin/products?${params}` : "/admin/products";
  }

  const returnTo = hrefFor({});
  const currentParams = (() => {
    const params = new URLSearchParams();
    const merged = { q, status, category, stock, sort: activeSort === "newest" ? undefined : activeSort };
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
    }
    return params.toString();
  })();

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Products</h1>
            <p className="mt-1 text-sm text-muted">
              {total} device{total === 1 ? "" : "s"} in the catalogue · {stockSum._sum.stock ?? 0} units on hand.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/products/import" className="btn btn-outline">
              <UploadIcon className="h-4 w-4" />
              Import CSV
            </Link>
            <a href="/api/admin/products/export" className="btn btn-outline">
              <DownloadIcon className="h-4 w-4" />
              Export CSV
            </a>
            <Link href="/admin/products/new" className="btn btn-primary">
              <PlusIcon className="h-4 w-4" />
              Add product
            </Link>
          </div>
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1">
          {STATUS_TABS.map((tab) => {
            const active = (status ?? "") === tab.key;
            return (
              <Link
                key={tab.key || "all"}
                href={hrefFor({ status: tab.key || undefined })}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active ? "bg-ink text-white" : "text-muted hover:text-ink"
                }`}
              >
                {tab.label} <span className={active ? "text-white/60" : "text-faint"}>{countFor(tab.key)}</span>
              </Link>
            );
          })}
        </div>

        {stock && (
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="rounded-full bg-red-50 px-2.5 py-1 font-semibold text-red-700">Out of stock only</span>
            <Link href={hrefFor({ stock: undefined })} className="font-semibold text-brand hover:underline">
              Show all stock levels
            </Link>
          </p>
        )}

        <form action="/admin/products" className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search by name, brand or slug…"
              className="field pl-9"
            />
          </div>
          <select name="category" defaultValue={category ?? ""} className="field sm:w-48" aria-label="Filter by category">
            <option value="">All categories</option>
            {categories.map((entry) => (
              <option key={entry.key} value={entry.key}>
                {entry.name}
              </option>
            ))}
          </select>
          <select name="sort" defaultValue={activeSort} className="field sm:w-52" aria-label="Sort products">
            {Object.entries(SORTS).map(([key, entry]) => (
              <option key={key} value={key}>
                {entry.label}
              </option>
            ))}
          </select>
          {status && <input type="hidden" name="status" value={status} />}
          {stock && <input type="hidden" name="stock" value={stock} />}
          <div className="flex gap-2">
            <button type="submit" className="btn btn-dark">
              Apply
            </button>
            {filtering && (
              <Link href="/admin/products" className="btn btn-outline">
                Reset
              </Link>
            )}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <SavedViews
              listKey="products"
              basePath="/admin/products"
              params={currentParams}
              initialViews={prefs.products?.views ?? []}
            />
            <ColumnControl
              listKey="products"
              tableId="products-table"
              initialHidden={prefs.products?.hidden ?? []}
              columns={[
                { key: "category", label: "Category" },
                { key: "price", label: "Price" },
                { key: "stock", label: "Stock" },
                { key: "status", label: "Status" },
              ]}
            />
          </div>
        </form>

        {bulk && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Bulk action applied to {Number(bulk).toLocaleString("en-AE")} product
            {Number(bulk) === 1 ? "" : "s"}. Storefront and inventory views were refreshed.
          </div>
        )}

        <form
          id="product-bulk-form"
          action={bulkUpdateProducts}
          className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-end"
        >
          <input type="hidden" name="returnTo" value={returnTo} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">Bulk actions</p>
            <p className="mt-0.5 text-xs text-faint">
              Tick products below, choose an action, then apply it to the selection.
            </p>
          </div>
          <div className="sm:w-52">
            <label className="label" htmlFor="bulk-action">
              Action
            </label>
            <select id="bulk-action" name="bulkAction" className="field" defaultValue="activate">
              <option value="activate">Activate listings</option>
              <option value="draft">Move to draft</option>
              <option value="sold">Mark sold</option>
              <option value="feature">Feature products</option>
              <option value="unfeature">Remove featured</option>
              <option value="category">Change category</option>
              <option value="price-up">Increase price by %</option>
              <option value="price-down">Reduce price by %</option>
            </select>
          </div>
          <div className="sm:w-44">
            <label className="label" htmlFor="bulk-category">
              Category
            </label>
            <select id="bulk-category" name="category" className="field" defaultValue={categories[0]?.key}>
              {categories.map((entry) => (
                <option key={entry.key} value={entry.key}>
                  {entry.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:w-32">
            <label className="label" htmlFor="bulk-percent">
              Price %
            </label>
            <input
              id="bulk-percent"
              name="percent"
              type="number"
              min="1"
              max="50"
              step="1"
              defaultValue="10"
              className="field"
            />
          </div>
          <button type="submit" className="btn btn-dark shrink-0">
            Apply to selected
          </button>
        </form>

        <div className="card overflow-hidden">
          {products.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-semibold text-ink">No products found</p>
              <p className="mt-1 text-sm text-muted">
                {filtering ? "Try a different search or filter." : "Add your first device to get started."}
              </p>
              {filtering ? (
                <Link href="/admin/products" className="btn btn-outline mt-5">
                  Clear filters
                </Link>
              ) : (
                <Link href="/admin/products/new" className="btn btn-primary mt-5">
                  <PlusIcon className="h-4 w-4" /> Add product
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table id="products-table" className="w-full min-w-[940px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface/70 text-left text-[11px] uppercase tracking-wider text-faint">
                    <th className="w-10 px-5 py-3">
                      <BulkSelectAll />
                    </th>
                    <th className="px-2 py-3 font-semibold">Product</th>
                    <th data-col="category" className="px-4 py-3 font-semibold">Category</th>
                    <th data-col="price" className="px-4 py-3 font-semibold">Price</th>
                    <th data-col="stock" className="px-4 py-3 font-semibold">Stock</th>
                    <th data-col="status" className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {products.map((product) => {
                    const image = parseJsonArray(product.images)[0];
                    const lowStock = product.stock > 0 && product.stock <= 1;
                    const days = daysOnHand(product.stockedAt);
                    const ageBucket = ageBucketFor(days);
                    return (
                      <tr key={product.id} className="align-middle transition hover:bg-surface/50">
                        <td className="px-5 py-3">
                          <input
                            type="checkbox"
                            name="ids"
                            value={product.id}
                            form="product-bulk-form"
                            className="product-select h-4 w-4 rounded border-line accent-[#f10e0e]"
                            aria-label={`Select ${product.name}`}
                          />
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex items-center gap-3">
                            <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                              {image ? (
                                <Image src={image} alt="" fill sizes="48px" className="object-cover" />
                              ) : (
                                <span className="grid h-full place-items-center text-[10px] text-faint">—</span>
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">{product.name}</p>
                              <p className="truncate text-xs text-faint">
                                {product.brand} · {product.condition}
                                {product.featured ? " · ★ Featured" : ""}
                                {product.views > 0 ? ` · ${product.views} views` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td data-col="category" className="px-4 py-3 text-muted">{categoryLabel(product.category)}</td>
                        <td data-col="price" className="px-4 py-3">
                          <span className="font-semibold text-ink">{formatAED(product.price)}</span>
                          {product.oldPrice && product.oldPrice > product.price && (
                            <span className="ml-2 text-xs text-faint line-through">{formatAED(product.oldPrice)}</span>
                          )}
                          {product.costPrice > 0 ? (
                            <p
                              className={`text-[11px] font-medium ${
                                product.price - product.costPrice > 0 ? "text-emerald-600" : "text-red-600"
                              }`}
                            >
                              {product.price - product.costPrice > 0 ? "+" : ""}
                              {formatAED(product.price - product.costPrice)} ·{" "}
                              {Math.round(((product.price - product.costPrice) / product.price) * 100)}%
                            </p>
                          ) : (
                            <p className="text-[11px] text-faint">no cost set</p>
                          )}
                        </td>
                        <td data-col="stock" className="px-4 py-3">
                          <span
                            className={`badge whitespace-nowrap ${
                              product.stock === 0
                                ? "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200"
                                : lowStock
                                  ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                                  : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                            }`}
                          >
                            {product.stock === 0 ? "None" : `${product.stock} in stock`}
                          </span>
                          {product.stock > 0 && (
                            <p className={`mt-0.5 text-[11px] font-medium ${ageBucket.text}`}>
                              {days === 0 ? "Received today" : `${days} days on hand`}
                            </p>
                          )}
                        </td>
                        <td data-col="status" className="px-4 py-3">
                          <form action={setProductStatus} className="inline-flex">
                            <input type="hidden" name="id" value={product.id} />
                            <input type="hidden" name="status" value={product.status === "active" ? "draft" : "active"} />
                            <button
                              type="submit"
                              title="Toggle active / draft"
                              className={`badge cursor-pointer ${
                                product.status === "active"
                                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                                  : product.status === "sold"
                                    ? "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200"
                                    : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                              }`}
                            >
                              {product.status}
                            </button>
                          </form>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              href={`/admin/products/${product.id}`}
                              className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface hover:text-ink"
                              aria-label={`Edit ${product.name}`}
                              title="Edit"
                            >
                              <PencilIcon className="h-4 w-4" />
                            </Link>
                            <a
                              href={`/products/${product.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface hover:text-ink"
                              aria-label={`View ${product.name} on the storefront`}
                              title="View on storefront"
                            >
                              <ExternalLinkIcon className="h-4 w-4" />
                            </a>
                            <form action={duplicateProduct}>
                              <input type="hidden" name="id" value={product.id} />
                              <button
                                type="submit"
                                className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface hover:text-ink"
                                title="Duplicate as draft"
                                aria-label={`Duplicate ${product.name}`}
                              >
                                <span className="text-base leading-none">⧉</span>
                              </button>
                            </form>
                            <form action={deleteProduct}>
                              <input type="hidden" name="id" value={product.id} />
                              <ConfirmButton
                                message={`Delete "${product.name}"? This cannot be undone.`}
                                className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-red-50 hover:text-red-600"
                                title="Delete"
                              >
                                <TrashIcon className="h-4 w-4" />
                              </ConfirmButton>
                            </form>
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

        <Pagination
          page={page}
          total={matching}
          hrefFor={(target) => hrefFor({ page: target > 1 ? String(target) : undefined })}
        />
      </div>
    </>
  );
}
