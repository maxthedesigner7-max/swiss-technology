import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "@/components/admin/form-controls";
import { PencilIcon, PlusIcon, SearchIcon, TagIcon, TrashIcon } from "@/components/icons";
import { deleteDiscount, toggleDiscount } from "@/lib/actions/discounts";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  discountStatus,
  discountValueLabel,
  DISCOUNT_TYPE_LABELS,
  type DiscountLike,
} from "@/lib/discounts";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Discounts — Admin" };

type SearchParams = { q?: string; status?: string; updated?: string };

export default async function AdminDiscountsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePermission("discounts");
  const { q, status, updated } = await searchParams;
  const filter = status === "active" || status === "inactive" ? status : "all";

  const discounts = await prisma.discount.findMany({
    orderBy: [{ active: "desc" }, { createdAt: "desc" }],
    take: 200,
  });

  const rows = discounts
    .map((discount) => ({ discount, state: discountStatus(discount as DiscountLike) }))
    .filter(({ discount }) => {
      if (filter === "active" && !discount.active) return false;
      if (filter === "inactive" && discount.active) return false;
      if (q) {
        const needle = q.toLowerCase();
        if (
          !discount.code.toLowerCase().includes(needle) &&
          !(discount.description ?? "").toLowerCase().includes(needle)
        ) {
          return false;
        }
      }
      return true;
    });

  const activeCount = discounts.filter((discount) => discountStatus(discount as DiscountLike).key === "active").length;
  const redemptions = discounts.reduce((sum, discount) => sum + discount.usedCount, 0);
  const usedUp = discounts.filter((discount) => discountStatus(discount as DiscountLike).key === "exhausted").length;

  const tiles = [
    { label: "Discount codes", value: `${discounts.length}`, hint: `${activeCount} live right now` },
    { label: "Redemptions", value: `${redemptions}`, hint: "orders that used a code" },
    { label: "Used up", value: `${usedUp}`, hint: "reached their usage limit" },
    { label: "Expired / inactive", value: `${discounts.length - activeCount - usedUp}`, hint: "kept for history" },
  ];

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Discounts</h1>
            <p className="mt-1 text-sm text-muted">
              Coupon codes for checkout — percentage, fixed amount or free delivery.
            </p>
          </div>
          <Link href="/admin/discounts/new" className="btn btn-primary">
            <PlusIcon className="h-4 w-4" />
            New discount
          </Link>
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {updated === "1" && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Discount saved. Checkout will validate it live.
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.label} className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-faint">{tile.label}</p>
              <p className="mt-2 text-2xl font-bold text-ink">{tile.value}</p>
              <p className="mt-1 text-xs text-faint">{tile.hint}</p>
            </div>
          ))}
        </div>

        <form className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              className="field pl-9"
              placeholder="Search code or description…"
              aria-label="Search discounts"
            />
          </div>
          <select name="status" defaultValue={filter} className="field sm:w-44" aria-label="Discount status">
            <option value="all">All codes</option>
            <option value="active">Active codes</option>
            <option value="inactive">Inactive codes</option>
          </select>
          <button type="submit" className="btn btn-outline">
            Filter
          </button>
          {(q || filter !== "all") && (
            <Link href="/admin/discounts" className="text-xs font-medium text-muted hover:text-brand">
              Clear
            </Link>
          )}
        </form>

        <section className="card overflow-hidden">
          {rows.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <TagIcon className="mx-auto h-8 w-8 text-line" />
              <p className="mt-3 text-sm font-semibold text-ink">No discounts in this view</p>
              <p className="mt-1 text-sm text-muted">Create a code to give customers a reason to check out.</p>
              <Link href="/admin/discounts/new" className="btn btn-primary mt-5">
                <PlusIcon className="h-4 w-4" />
                New discount
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-surface/70 text-[11px] uppercase tracking-wider text-faint">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Code</th>
                    <th className="px-4 py-3 font-semibold">Offer</th>
                    <th className="px-4 py-3 font-semibold">Minimum</th>
                    <th className="px-4 py-3 font-semibold">Usage</th>
                    <th className="px-4 py-3 font-semibold">Schedule</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map(({ discount, state }) => (
                    <tr key={discount.id} className="transition hover:bg-surface/50">
                      <td className="px-5 py-4">
                        <Link
                          href={`/admin/discounts/${discount.id}`}
                          className="font-mono text-sm font-bold text-ink transition hover:text-brand"
                        >
                          {discount.code}
                        </Link>
                        <p className="mt-0.5 max-w-[220px] truncate text-xs text-faint">
                          {discount.description || DISCOUNT_TYPE_LABELS[discount.type] || discount.type}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs font-medium text-ink">
                        {discountValueLabel(discount.type, discount.value)}
                      </td>
                      <td className="px-4 py-4 text-xs text-muted">
                        {discount.minSubtotal > 0 ? `AED ${discount.minSubtotal.toLocaleString("en-AE")}` : "None"}
                      </td>
                      <td className="px-4 py-4 text-xs text-muted">
                        {discount.usedCount}
                        {discount.maxUses !== null ? ` / ${discount.maxUses}` : " / ∞"}
                      </td>
                      <td className="px-4 py-4 text-xs text-muted">
                        <p>From {discount.startsAt ? formatDate(discount.startsAt) : "now"}</p>
                        <p className="mt-0.5 text-faint">
                          {discount.endsAt ? `Until ${formatDate(discount.endsAt)}` : "No end date"}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`badge ${state.className}`}>{state.label}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/admin/discounts/${discount.id}`}
                            className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface hover:text-ink"
                            aria-label={`Edit ${discount.code}`}
                            title="Edit"
                          >
                            <PencilIcon className="h-4 w-4" />
                          </Link>
                          <form action={toggleDiscount}>
                            <input type="hidden" name="id" value={discount.id} />
                            <button
                              type="submit"
                              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted transition hover:bg-surface hover:text-ink"
                              title={discount.active ? "Deactivate" : "Activate"}
                            >
                              {discount.active ? "Pause" : "Activate"}
                            </button>
                          </form>
                          {discount.usedCount === 0 && (
                            <form action={deleteDiscount}>
                              <input type="hidden" name="id" value={discount.id} />
                              <ConfirmButton
                                message={`Delete discount "${discount.code}"?`}
                                className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-red-50 hover:text-red-600"
                                title="Delete"
                              >
                                <TrashIcon className="h-4 w-4" />
                              </ConfirmButton>
                            </form>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
