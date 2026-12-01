import type { Metadata } from "next";
import { CategoryCreateCard, CategorySectionsList, type AdminCategoryRow } from "@/components/admin/category-manager";
import { getCategories } from "@/lib/categories";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Categories — Admin" };

type SearchParams = { saved?: string; deleted?: string; error?: string };

export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePermission("products");
  const { saved, deleted, error } = await searchParams;

  const categories = await getCategories();
  const [rows, countRows, activeRows] = await Promise.all([
    prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.product.groupBy({ by: ["category"], _count: { _all: true } }),
    prisma.product.groupBy({ by: ["category"], where: { status: "active" }, _count: { _all: true } }),
  ]);

  const totalCounts: Record<string, number> = {};
  for (const row of countRows) totalCounts[row.category] = row._count._all;
  const liveCounts: Record<string, number> = {};
  for (const row of activeRows) liveCounts[row.category] = row._count._all;

  const known = new Set(categories.map((category) => category.key));
  const orphaned = countRows.filter((row) => !known.has(row.category));

  const adminRows: AdminCategoryRow[] = rows.map((row) => ({
    id: row.id,
    key: row.key,
    name: row.name,
    nameAr: row.nameAr,
    icon: row.icon,
    description: row.description,
    descriptionAr: row.descriptionAr,
    badge: row.badge,
    badgeAr: row.badgeAr,
    visible: row.visible,
    showOnHome: row.showOnHome,
    showInFooter: row.showInFooter,
    showHomeSection: row.showHomeSection,
    homeLimit: row.homeLimit,
    image: row.image,
  }));

  const visibleCount = adminRows.filter((row) => row.visible).length;
  const homeTileCount = adminRows.filter((row) => row.visible && row.showOnHome).length;
  const homeSectionCount = adminRows.filter((row) => row.visible && row.showHomeSection).length;

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-bold tracking-tight text-ink">Category sections</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted">
            Create, reorder, customize or remove category sections across your store — from core devices to
            Computer Accessories, Chargers, Mobile Parts and more. Control each section&apos;s icon, photo, badge,
            description, URL slug and where it appears.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-muted">
            <span className="rounded-full bg-surface px-3 py-1 text-ink">
              {adminRows.length} total section{adminRows.length === 1 ? "" : "s"}
            </span>
            <span className="rounded-full bg-surface px-3 py-1">{visibleCount} visible in shop</span>
            <span className="rounded-full bg-surface px-3 py-1">{homeTileCount} home tiles</span>
            <span className="rounded-full bg-surface px-3 py-1">{homeSectionCount} dedicated home sections</span>
          </div>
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
            Saved &ldquo;{saved}&rdquo;. The storefront shows the change straight away.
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
            Products to pick one, or create a section with that matching URL slug below.
          </p>
        )}

        <CategoryCreateCard existingKeys={adminRows.map((row) => row.key)} />

        <CategorySectionsList rows={adminRows} totalCounts={totalCounts} liveCounts={liveCounts} />
      </div>
    </>
  );
}
