import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, PlusIcon, SearchIcon, WhatsAppIcon } from "@/components/icons";
import { Avatar, PAGE_SIZE, Pagination, pageFrom } from "@/components/admin/ui-kit";
import { createCustomer } from "@/lib/actions/customers";
import { whatsappNumber } from "@/lib/customers";
import { containsText, prisma } from "@/lib/db";
import { formatAED, formatDate } from "@/lib/format";
import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Customers — Admin" };

const SORTS: Record<string, { label: string }> = {
  recent: { label: "Newest first" },
  spend: { label: "Highest lifetime value" },
  orders: { label: "Most orders" },
  name: { label: "Name A–Z" },
};

type SearchParams = { q?: string; sort?: string; page?: string };

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePermission("customers");
  const { q, sort, page: rawPage } = await searchParams;
  const page = pageFrom(rawPage);
  const activeSort = sort && SORTS[sort] ? sort : "recent";

  const where = q
    ? { OR: [{ name: containsText(q) }, { email: containsText(q) }, { phone: containsText(q) }] }
    : {};

  const [customers, aggregates, optedIn, totalProfiles] = await Promise.all([
    prisma.customer.findMany({ where, orderBy: { createdAt: "desc" } }),
    prisma.order.groupBy({
      by: ["customerId"],
      where: { customerId: { not: null }, status: { not: "cancelled" } },
      _sum: { total: true },
      _count: { _all: true },
      _max: { createdAt: true },
    }),
    prisma.customer.count({ where: { marketingConsent: true } }),
    prisma.customer.count(),
  ]);

  const statsById = new Map(aggregates.map((row) => [row.customerId as string, row]));

  const rows = customers.map((customer) => {
    const stats = statsById.get(customer.id);
    return {
      customer,
      orders: stats?._count._all ?? 0,
      spend: stats?._sum.total ?? 0,
      lastOrder: stats?._max.createdAt ?? null,
    };
  });

  if (activeSort === "spend") rows.sort((a, b) => b.spend - a.spend || a.customer.name.localeCompare(b.customer.name));
  else if (activeSort === "orders") rows.sort((a, b) => b.orders - a.orders || b.spend - a.spend);
  else if (activeSort === "name") rows.sort((a, b) => a.customer.name.localeCompare(b.customer.name));

  // Sorting uses order totals worked out above, so the page is cut after sorting.
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const repeat = aggregates.filter((row) => row._count._all >= 2).length;
  const lifetime = aggregates.reduce((sum, row) => sum + (row._sum.total ?? 0), 0);
  const topSpend = rows.length ? Math.max(...rows.map((row) => row.spend)) : 0;
  const filtering = Boolean(q || sort);

  const tiles = [
    { label: "Customer profiles", value: `${totalProfiles}`, hint: "created from orders or by hand" },
    { label: "Repeat buyers", value: `${repeat}`, hint: "two or more orders" },
    { label: "Lifetime value", value: formatAED(lifetime), hint: "cancelled orders excluded" },
    { label: "Marketing opt-ins", value: `${optedIn}`, hint: "happy to hear from us" },
  ];

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Customers</h1>
            <p className="mt-1 text-sm text-muted">
              {customers.length} profile{customers.length === 1 ? "" : "s"}
              {filtering ? " matching this view" : ""} · {repeat} repeat buyer{repeat === 1 ? "" : "s"} · top spend{" "}
              {topSpend > 0 ? formatAED(topSpend) : "—"}.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.label} className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-faint">{tile.label}</p>
              <p className="mt-2 text-2xl font-bold text-ink">{tile.value}</p>
              <p className="mt-1 text-xs text-faint">{tile.hint}</p>
            </div>
          ))}
        </div>

        <details className="card overflow-hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
            <span className="flex items-center gap-2 text-sm font-semibold text-ink">
              <PlusIcon className="h-4 w-4 text-brand" />
              Add a customer by hand
            </span>
            <span className="text-xs text-faint">for phone or WhatsApp sales</span>
          </summary>
          <form action={createCustomer} className="grid gap-4 border-t border-line p-5 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="new-name">
                Full name
              </label>
              <input id="new-name" name="name" className="field" placeholder="Aisha Al Mansoori" required />
            </div>
            <div>
              <label className="label" htmlFor="new-phone">
                Phone
              </label>
              <input id="new-phone" name="phone" className="field" placeholder="+971 50 123 4567" required />
            </div>
            <div>
              <label className="label" htmlFor="new-email">
                Email <span className="font-normal text-faint">(optional)</span>
              </label>
              <input id="new-email" name="email" type="email" className="field" placeholder="aisha@example.com" />
            </div>
            <div>
              <label className="label" htmlFor="new-emirate">
                City / emirate <span className="font-normal text-faint">(optional)</span>
              </label>
              <input id="new-emirate" name="emirate" className="field" placeholder="Dubai" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="new-address">
                Address <span className="font-normal text-faint">(optional)</span>
              </label>
              <input id="new-address" name="address" className="field" placeholder="Street, building, area" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="new-notes">
                Notes <span className="font-normal text-faint">(optional)</span>
              </label>
              <textarea
                id="new-notes"
                name="notes"
                rows={2}
                className="field resize-y"
                placeholder="Prefers WhatsApp, interested in trade-ins, etc."
              />
            </div>
            <label className="flex items-start gap-2.5 text-sm text-ink-soft sm:col-span-2">
              <input type="checkbox" name="marketingConsent" className="mt-0.5 h-4 w-4 rounded border-line accent-[#f10e0e]" />
              <span>Happy to receive offers and stock alerts</span>
            </label>
            <div className="flex items-center gap-3 sm:col-span-2">
              <button type="submit" className="btn btn-primary">
                Add customer
              </button>
              <p className="text-xs text-faint">
                If the phone or email already exists, that profile is updated instead of duplicated.
              </p>
            </div>
          </form>
        </details>

        <form action="/admin/customers" className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search by name, email or phone…"
              className="field pl-9"
            />
          </div>
          <select name="sort" defaultValue={activeSort} className="field sm:w-56" aria-label="Sort customers">
            {Object.entries(SORTS).map(([key, entry]) => (
              <option key={key} value={key}>
                {entry.label}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button type="submit" className="btn btn-dark">
              Apply
            </button>
            {filtering && (
              <Link href="/admin/customers" className="btn btn-outline">
                Reset
              </Link>
            )}
          </div>
        </form>

        <div className="card overflow-hidden">
          {rows.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-semibold text-ink">No customers found</p>
              <p className="mt-1 text-sm text-muted">
                {filtering
                  ? "Try a different search."
                  : "Profiles appear automatically when a customer checks out or reserves a device."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface/70 text-left text-[11px] uppercase tracking-wider text-faint">
                    <th className="px-5 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Contact</th>
                    <th className="px-4 py-3 font-semibold">Orders</th>
                    <th className="px-4 py-3 font-semibold">Lifetime value</th>
                    <th className="px-4 py-3 font-semibold">Last order</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {pageRows.map(({ customer, orders, spend, lastOrder }) => (
                    <tr key={customer.id} className="align-middle transition hover:bg-surface/50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={customer.name} />
                          <div className="min-w-0">
                            <Link
                              href={`/admin/customers/${customer.id}`}
                              className="truncate font-semibold text-ink transition hover:text-brand"
                            >
                              {customer.name}
                            </Link>
                            <p className="truncate text-xs text-faint">
                              Since {formatDate(customer.createdAt)}
                              {customer.marketingConsent ? " · marketing OK" : ""}
                              {customer.passwordHash ? " · online account" : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {customer.email ? (
                          <a href={`mailto:${customer.email}`} className="block truncate text-muted transition hover:text-brand">
                            {customer.email}
                          </a>
                        ) : (
                          <p className="text-faint">No email</p>
                        )}
                        <p className="mt-0.5 flex items-center gap-2 text-xs text-faint">
                          <a href={`tel:${customer.phone}`} className="transition hover:text-brand">
                            {customer.phone}
                          </a>
                          <a
                            href={`https://wa.me/${whatsappNumber(customer.phone)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#25d366] transition hover:opacity-80"
                            title="Message on WhatsApp"
                            aria-label={`WhatsApp ${customer.name}`}
                          >
                            <WhatsAppIcon className="h-3.5 w-3.5" />
                          </a>
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`badge ${
                            orders >= 2
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                              : orders === 1
                                ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
                                : "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200"
                          }`}
                        >
                          {orders === 0 ? "No orders" : `${orders} order${orders === 1 ? "" : "s"}`}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-ink">{spend > 0 ? formatAED(spend) : "—"}</span>
                        {orders > 0 && (
                          <p className="text-[11px] text-faint">≈ {formatAED(Math.round(spend / orders))} per order</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted">{lastOrder ? formatDate(lastOrder) : "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/customers/${customer.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink-soft transition hover:border-faint hover:text-ink"
                          >
                            View <ArrowRightIcon className="h-3 w-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={page}
            total={rows.length}
            hrefFor={(target) => {
              const params = new URLSearchParams();
              if (q) params.set("q", q);
              if (sort) params.set("sort", sort);
              if (target > 1) params.set("page", String(target));
              return params.size ? `/admin/customers?${params}` : "/admin/customers";
            }}
          />
        </div>
      </div>
    </>
  );
}
