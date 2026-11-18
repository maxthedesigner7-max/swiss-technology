import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton, OrderStatusForm } from "@/components/admin/form-controls";
import { SavedViews } from "@/components/admin/list-views";
import { Avatar, PAGE_SIZE, Pagination, pageFrom, StatusPill } from "@/components/admin/ui-kit";
import { ArrowRightIcon, MailIcon, PhoneIcon, SearchIcon, StoreIcon, TrashIcon, TruckIcon, WhatsAppIcon } from "@/components/icons";
import { deleteOrder, updateOrderStatus } from "@/lib/actions/orders";
import { containsText, prisma } from "@/lib/db";
import { getActiveSession } from "@/lib/auth";
import { getUserPreferences } from "@/lib/preferences";
import { formatAED, formatDateTime } from "@/lib/format";
import { buildOrderMessage, customerWhatsAppLink } from "@/lib/order-messages";
import {
  FULFILMENT_STATUSES,
  FULFILMENT_STATUS_LABELS,
  ORDER_OPEN_STATUSES,
  ORDER_REVENUE_STATUSES,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  paymentLabel,
  paymentStatusLabel,
} from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Orders — Admin" };

type SearchParams = { q?: string; status?: string; payment?: string; fulfilment?: string; returns?: string; page?: string };

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { q, status, payment, fulfilment } = await searchParams;
  // `returns=requested` (linked from the notifications) lists orders with a return to inspect.
  const returns = (await searchParams).returns === "requested" ? "requested" : undefined;
  const user = await getActiveSession();
  const prefs = user ? await getUserPreferences(user.id) : {};
  const showMoney = Boolean(user?.permissions.includes("reports"));
  const page = pageFrom((await searchParams).page);

  const currentParams = (() => {
    const params = new URLSearchParams();
    const merged = { q, status, payment, fulfilment, returns };
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
    }
    return params.toString();
  })();

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (payment) where.paymentStatus = payment;
  if (fulfilment) where.fulfilmentStatus = fulfilment;
  if (returns) where.returns = { some: { status: "requested" } };
  if (q) {
    where.OR = [
      { reference: containsText(q) },
      { customer: containsText(q) },
      { email: containsText(q) },
      { phone: containsText(q) },
      { address: containsText(q) },
      { emirate: containsText(q) },
      { trackingNumber: containsText(q) },
      { carrier: containsText(q) },
      { items: { some: { units: { some: { serial: containsText(q) } } } } },
    ];
  }

  const [orders, counts, total, revenue, matching] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { items: true },
    }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.order.count(),
    prisma.order.aggregate({
      _sum: { total: true },
      where: { status: { in: [...ORDER_REVENUE_STATUSES] } },
    }),
    prisma.order.count({ where }),
  ]);

  const countFor = (key: string) =>
    key ? (counts.find((row) => row.status === key)?._count._all ?? 0) : total;
  const openCount = ORDER_OPEN_STATUSES.reduce((sum, key) => sum + countFor(key), 0);

  const tabs = [{ key: "", label: "All" }, ...ORDER_STATUSES.map((s) => ({ key: s, label: s }))];

  const withoutReturns = new URLSearchParams(currentParams);
  withoutReturns.delete("returns");
  const withoutReturnsHref = withoutReturns.size ? `/admin/orders?${withoutReturns}` : "/admin/orders";

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-bold tracking-tight text-ink">Orders</h1>
          <p className="mt-1 text-sm text-muted">
            {total} order{total === 1 ? "" : "s"} · {openCount} needing action
            {showMoney ? ` · ${formatAED(revenue._sum.total ?? 0)} booked.` : "."}
          </p>
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1">
            {tabs.map((tab) => {
              const params = new URLSearchParams();
              if (tab.key) params.set("status", tab.key);
              if (q) params.set("q", q);
              if (payment) params.set("payment", payment);
              if (fulfilment) params.set("fulfilment", fulfilment);
              if (returns) params.set("returns", returns);
              const href = params.toString() ? `/admin/orders?${params}` : "/admin/orders";
              const active = (status ?? "") === tab.key;
              return (
                <Link
                  key={tab.key || "all"}
                  href={href}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    active ? "bg-ink text-white" : "text-muted hover:text-ink"
                  }`}
                >
                  {tab.label} <span className={active ? "text-white/60" : "text-faint"}>{countFor(tab.key)}</span>
                </Link>
              );
            })}
          </div>

          <form action="/admin/orders" className="relative w-full sm:max-w-xs">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search reference, name, phone…"
              className="field pl-9"
            />
            {status && <input type="hidden" name="status" value={status} />}
            {payment && <input type="hidden" name="payment" value={payment} />}
            {fulfilment && <input type="hidden" name="fulfilment" value={fulfilment} />}
            {returns && <input type="hidden" name="returns" value={returns} />}
          </form>
        </div>

        {returns && (
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="rounded-full bg-violet-50 px-2.5 py-1 font-semibold text-violet-700">
              Returns awaiting inspection
            </span>
            <Link href={withoutReturnsHref} className="font-semibold text-brand hover:underline">
              Show all orders
            </Link>
          </p>
        )}

        <form action="/admin/orders" className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-white px-4 py-3">
          {q && <input type="hidden" name="q" value={q} />}
          {status && <input type="hidden" name="status" value={status} />}
          {returns && <input type="hidden" name="returns" value={returns} />}
          <label className="label mb-0">
            Payment
            <select name="payment" defaultValue={payment ?? ""} className="field mt-1 min-w-[10rem] font-normal">
              <option value="">Any payment</option>
              {PAYMENT_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {paymentStatusLabel(value)}
                </option>
              ))}
            </select>
          </label>
          <label className="label mb-0">
            Fulfilment
            <select name="fulfilment" defaultValue={fulfilment ?? ""} className="field mt-1 min-w-[10rem] font-normal">
              <option value="">Any fulfilment</option>
              {FULFILMENT_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {FULFILMENT_STATUS_LABELS[value] ?? value}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn btn-outline text-xs">
            Apply filters
          </button>
          {(payment || fulfilment) && (
            <Link
              href={`/admin/orders${status || q ? `?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}) })}` : ""}`}
              className="pb-2 text-xs font-semibold text-brand hover:underline"
            >
              Clear filters
            </Link>
          )}
          <div className="ml-auto">
            <SavedViews
              listKey="orders"
              basePath="/admin/orders"
              params={currentParams}
              initialViews={prefs.orders?.views ?? []}
            />
          </div>
        </form>

        {orders.length === 0 ? (
          <div className="card px-6 py-16 text-center">
            <p className="text-sm font-semibold text-ink">No orders found</p>
            <p className="mt-1 text-sm text-muted">
              {q || status || payment || fulfilment
                ? "Try a different filter or search."
                : "Orders placed at checkout will appear here."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <article key={order.id} className="card overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-line bg-surface/50 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Avatar name={order.customer} size="sm" />
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="font-mono text-sm font-semibold text-ink transition hover:text-brand"
                    >
                      {order.reference}
                    </Link>
                    <StatusPill status={order.status} />
                    <StatusPill status={order.paymentStatus} label={paymentStatusLabel(order.paymentStatus)} />
                    <StatusPill
                      status={order.fulfilmentStatus}
                      label={FULFILMENT_STATUS_LABELS[order.fulfilmentStatus] ?? order.fulfilmentStatus}
                    />
                    <span className="flex items-center gap-1 text-[11px] font-medium text-muted">
                      {order.fulfillment === "pickup" ? (
                        <StoreIcon className="h-3.5 w-3.5" />
                      ) : (
                        <TruckIcon className="h-3.5 w-3.5" />
                      )}
                      {order.fulfillment === "pickup" ? "Pickup" : "Delivery"}
                    </span>
                    <span className="text-[11px] text-faint">{paymentLabel(order.paymentMethod)}</span>
                    <span className="text-xs text-faint">{formatDateTime(order.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-base font-bold text-ink">{formatAED(order.total)}</p>
                    {user?.role === "owner" && (
                      <form action={deleteOrder}>
                        <input type="hidden" name="id" value={order.id} />
                        <ConfirmButton
                          message={`Delete order ${order.reference}? Held stock will be returned to the catalogue.`}
                          className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-red-50 hover:text-red-600"
                          title="Delete order"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </ConfirmButton>
                      </form>
                    )}
                  </div>
                </div>

                <div
                  data-col="contact"
                  className="grid grid-cols-[minmax(0,1fr)] gap-5 px-5 py-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] lg:items-start"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">{order.customer}</p>
                    <div className="mt-1.5 space-y-1 text-xs text-muted">
                      {order.email && (
                        <a href={`mailto:${order.email}`} className="flex items-center gap-1.5 hover:text-brand">
                          <MailIcon className="h-3.5 w-3.5" />
                          {order.email}
                        </a>
                      )}
                      <a href={`tel:${order.phone}`} className="flex items-center gap-1.5 hover:text-brand">
                        <PhoneIcon className="h-3.5 w-3.5" />
                        {order.phone}
                      </a>
                      <a
                        href={customerWhatsAppLink(
                          order.phone,
                          buildOrderMessage("confirmation", "en", {
                            reference: order.reference,
                            customer: order.customer,
                            phone: order.phone,
                            email: order.email,
                            items: order.items.map((item) => ({
                              name: item.name,
                              qty: item.qty,
                              price: item.price,
                            })),
                            total: order.total,
                            fulfillment: order.fulfillment,
                            address: order.address,
                            emirate: order.emirate,
                            status: order.status,
                            paymentStatus: order.paymentStatus,
                          }).body,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 hover:text-brand"
                        title="Send the order confirmation on WhatsApp"
                      >
                        <WhatsAppIcon className="h-3.5 w-3.5" />
                        Message on WhatsApp
                      </a>
                      {order.fulfillment === "pickup" ? (
                        <p className="pl-5 text-faint">Collecting from the store</p>
                      ) : (
                        <p className="pl-5 text-faint">
                          {order.address}
                          {order.emirate ? `, ${order.emirate}` : ""}
                        </p>
                      )}
                    </div>
                  </div>

                  <div data-col="items">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">
                      {order.items.reduce((sum, item) => sum + item.qty, 0)} item
                      {order.items.reduce((sum, item) => sum + item.qty, 0) === 1 ? "" : "s"}
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex items-baseline justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate text-ink-soft">
                            {item.name}
                            {item.qty > 1 ? ` × ${item.qty}` : ""}
                          </span>
                          <span className="shrink-0 text-xs font-semibold text-ink">
                            {formatAED(item.price * item.qty)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {order.notes && (
                      <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-xs text-muted">
                        <span className="font-semibold text-ink-soft">Note: </span>
                        {order.notes}
                      </p>
                    )}
                  </div>

                  <div className="lg:w-44">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">Status</p>
                    <OrderStatusForm
                      action={updateOrderStatus}
                      orderId={order.id}
                      status={order.status}
                      statuses={ORDER_STATUSES}
                      label={`Status of order ${order.reference}`}
                      className="mt-1.5"
                    />
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                    >
                      View details <ArrowRightIcon className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <Pagination
          page={page}
          total={matching}
          hrefFor={(target) => {
            const params = new URLSearchParams(currentParams);
            if (target > 1) params.set("page", String(target));
            return params.size ? `/admin/orders?${params}` : "/admin/orders";
          }}
        />
      </div>
    </>
  );
}
