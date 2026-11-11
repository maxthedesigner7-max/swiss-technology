import type { Metadata } from "next";
import Link from "next/link";
import { CategoryImageField } from "@/components/admin/category-image-field";
import { ConfirmButton } from "@/components/admin/form-controls";
import { TrashIcon } from "@/components/icons";
import { createCategory, deleteCategory, moveCategory, updateCategory } from "@/lib/actions/categories";
import { requirePermission } from "@/lib/auth";
import { getCategories } from "@/lib/categories";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Categories — Admin" };

type SearchParams = { saved?: string; deleted?: string; error?: string };

function Check({ name, defaultChecked, label, hint }: { name: string; defaultChecked: boolean; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-sm text-ink" title={hint}>
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 accent-[#f10e0e]" />
      <span>{label}</span>
    </label>
  );
}

export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePermission("products");
  const { saved, deleted, error } = await searchParams;

  const categories = await getCategories();
  const [rows, countRows, activeRows] = await Promise.all([
    prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.product.groupBy({ by: ["category"], _count: { _all: true } }),
    prisma.product.groupBy({ by: ["category"], where: { status: "active" }, _count: { _all: true } }),
  ]);
  const total = new Map(countRows.map((row) => [row.category, row._count._all]));
  const active = new Map(activeRows.map((row) => [row.category, row._count._all]));
  const known = new Set(categories.map((category) => category.key));
  const orphaned = countRows.filter((row) => !known.has(row.category));

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-bold tracking-tight text-ink">Categories</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            The categories customers see in the shop filters, the footer and the &ldquo;Shop by category&rdquo; tiles on
            the home page. Order them with the arrows; hide the ones you don&apos;t sell right now.
          </p>
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {saved && !error && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Saved &ldquo;{saved}&rdquo;. The shop shows the change straight away.
          </p>
        )}
        {deleted && !error && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Deleted &ldquo;{deleted}&rdquo;.
          </p>
        )}
        {orphaned.length > 0 && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {orphaned.map((row) => `${row._count._all} product${row._count._all === 1 ? "" : "s"} in "${row.category}"`).join(", ")}{" "}
            {orphaned.length === 1 ? "has" : "have"} no category here. Edit {orphaned.length === 1 ? "it" : "them"} under
            Products to pick one.
          </p>
        )}

        {/* Add ------------------------------------------------------- */}
        <section className="card p-5">
          <h2 className="text-sm font-semibold text-ink">Add a category</h2>
          <form action={createCategory} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto_auto] md:items-end">
            <div>
              <label className="label" htmlFor="new-name">Name (English)</label>
              <input id="new-name" name="name" className="field" placeholder="e.g. Desktop PCs" maxLength={60} required />
            </div>
            <div>
              <label className="label" htmlFor="new-name-ar">Name (Arabic)</label>
              <input id="new-name-ar" name="nameAr" className="field" placeholder="مثال: أجهزة كمبيوتر مكتبية" maxLength={60} dir="rtl" />
            </div>
            <div className="flex gap-4 pb-2.5">
              <Check name="visible" defaultChecked label="In shop" />
              <Check name="showOnHome" defaultChecked label="On home page" />
            </div>
            <button type="submit" className="btn btn-primary">Add category</button>
          </form>
          <p className="mt-2 text-xs text-faint">
            The English name also becomes the category&apos;s web address (e.g. /shop?category=desktop-pcs). Assign
            products to it from the product form, or in bulk from Products → select → Change category.
          </p>
        </section>

        {/* List ------------------------------------------------------ */}
        <section className="space-y-3">
          {rows.map((category, index) => {
            const count = total.get(category.key) ?? 0;
            const live = active.get(category.key) ?? 0;
            return (
              <article key={category.id} className={`card overflow-hidden ${category.visible ? "" : "opacity-80"}`}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface/50 px-5 py-2.5">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-faint">#{index + 1}</span>
                    <span className="truncate text-sm font-semibold text-ink">{category.name}</span>
                    {!category.visible && <span className="badge bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200">Hidden</span>}
                    {category.visible && category.showOnHome && (
                      <span className="badge bg-sky-50 text-sky-700 ring-1 ring-sky-200">Home page</span>
                    )}
                    <Link
                      href={`/admin/products?category=${encodeURIComponent(category.key)}`}
                      className="text-xs text-muted hover:text-brand"
                    >
                      {live} live · {count} total product{count === 1 ? "" : "s"}
                    </Link>
                  </div>
                  <div className="flex items-center gap-1">
                    <form action={moveCategory}>
                      <input type="hidden" name="id" value={category.id} />
                      <input type="hidden" name="direction" value="up" />
                      <button
                        type="submit"
                        disabled={index === 0}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white text-sm text-ink-soft transition hover:text-ink disabled:opacity-30"
                        title="Move up"
                        aria-label={`Move ${category.name} up`}
                      >
                        ↑
                      </button>
                    </form>
                    <form action={moveCategory}>
                      <input type="hidden" name="id" value={category.id} />
                      <input type="hidden" name="direction" value="down" />
                      <button
                        type="submit"
                        disabled={index === rows.length - 1}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white text-sm text-ink-soft transition hover:text-ink disabled:opacity-30"
                        title="Move down"
                        aria-label={`Move ${category.name} down`}
                      >
                        ↓
                      </button>
                    </form>
                    <form action={deleteCategory}>
                      <input type="hidden" name="id" value={category.id} />
                      <ConfirmButton
                        message={`Delete the category "${category.name}"? This cannot be undone.`}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-red-50 hover:text-red-600"
                        title={count > 0 ? "Move its products to another category first" : "Delete category"}
                      >
                        <TrashIcon className="h-4 w-4" />
                      </ConfirmButton>
                    </form>
                  </div>
                </div>

                <form action={updateCategory} className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
                  <input type="hidden" name="id" value={category.id} />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-2">
                    <div>
                      <label className="label" htmlFor={`name-${category.id}`}>Name (English)</label>
                      <input
                        id={`name-${category.id}`}
                        name="name"
                        defaultValue={category.name}
                        className="field"
                        maxLength={60}
                        required
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor={`name-ar-${category.id}`}>Name (Arabic)</label>
                      <input
                        id={`name-ar-${category.id}`}
                        name="nameAr"
                        defaultValue={category.nameAr ?? ""}
                        className="field"
                        maxLength={60}
                        dir="rtl"
                        placeholder="Falls back to English"
                      />
                    </div>
                    <div>
                      <p className="label">Home page tile photo</p>
                      <CategoryImageField initial={category.image} label={`Tile photo for ${category.name}`} />
                    </div>
                    <div className="space-y-2 sm:pt-6">
                      <Check name="visible" defaultChecked={category.visible} label="Show in the shop (filters & footer)" />
                      <Check name="showOnHome" defaultChecked={category.showOnHome} label="Show as a tile on the home page" />
                      <p className="font-mono text-[11px] text-faint">/shop?category={category.key}</p>
                    </div>
                  </div>
                  <button type="submit" className="btn btn-outline">Save</button>
                </form>
              </article>
            );
          })}
        </section>
      </div>
    </>
  );
}
