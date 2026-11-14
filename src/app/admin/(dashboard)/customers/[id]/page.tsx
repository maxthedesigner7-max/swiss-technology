import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomerPasswordReset } from "@/components/admin/customer-password-reset";
import { ConfirmButton } from "@/components/admin/form-controls";
import { ArrowLeftIcon, PhoneIcon, TrashIcon, WhatsAppIcon } from "@/components/icons";
import { deleteCustomer, updateCustomer } from "@/lib/actions/customers";
import { whatsappNumber } from "@/lib/customers";
import { prisma } from "@/lib/db";
import { formatAED, formatDate, formatDateTime } from "@/lib/format";
import { ORDER_STATUS_STYLES, PAYMENT_STATUS_STYLES, paymentStatusLabel } from "@/lib/site";
import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Customer — Admin" };

export default async function AdminCustomerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requirePermission("customers");
  const { id } = await params;
  const { saved, error } = await searchParams;

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: { orders: { orderBy: { createdAt: "desc" }, include: { items: true } } },
  });
  if (!customer) notFound();

  const activity = await prisma.activityEvent.findMany({
    where: { entityType: "customer", entityId: id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const booked = customer.orders.filter((order) => order.status !== "cancelled");
  const spend = booked.reduce((sum, order) => sum + order.total, 0);
  const lastOrder = customer.orders[0]?.createdAt ?? null;
  const aov = booked.length ? Math.round(spend / booked.length) : 0;

  const tiles = [
    { label: "Orders", value: `${customer.orders.length}`, hint: booked.length === customer.orders.length ? "none cancelled" : `${customer.orders.length - booked.length} cancelled` },
    { label: "Lifetime spend", value: spend > 0 ? formatAED(spend) : "—", hint: "cancelled orders excluded" },
    { label: "Average order", value: aov > 0 ? formatAED(aov) : "—", hint: "lifetime spend ÷ orders" },
    { label: "Last purchase", value: lastOrder ? formatDate(lastOrder) : "—", hint: lastOrder ? formatDateTime(lastOrder) : "no orders yet" },
  ];

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <Link
            href="/admin/customers"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-brand"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            All customers
          </Link>

          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-ink">{customer.name}</h1>
                {booked.length >= 2 && (
                  <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">Repeat buyer</span>
                )}
                {customer.marketingConsent && (
                  <span className="badge bg-sky-50 text-sky-700 ring-1 ring-sky-200">Marketing OK</span>
                )}
                {customer.passwordHash && (
                  <span className="badge bg-violet-50 text-violet-700 ring-1 ring-violet-200">Online account</span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted">
                {customer.email && (
                  <a href={`mailto:${customer.email}`} className="font-medium transition hover:text-brand">
                    {customer.email}
                  </a>
                )}
                <a href={`tel:${customer.phone}`} className="inline-flex items-center gap-1.5 transition hover:text-brand">
                  <PhoneIcon className="h-3.5 w-3.5" />
                  {customer.phone}
                </a>
                <span className="text-faint">Customer since {formatDate(customer.createdAt)}</span>
              </div>
            </div>

            <a
              href={`https://wa.me/${whatsappNumber(customer.phone)}?text=${encodeURIComponent(
                `Hi ${customer.name.split(" ")[0]}, it's Swiss Technology.`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn shrink-0 bg-[#25d366] text-white hover:bg-[#1fb457]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              Message on WhatsApp
            </a>
          </div>
        </div>
      </div>

      <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {saved && (
          <p className="rounded-lg bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-700 ring-1 ring-emerald-200">
            Customer profile saved.
          </p>
        )}
        {error && (
          <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 ring-1 ring-red-200">
            {error === "account"
              ? "Another online account already uses that email or mobile number — each account signs in with its own."
              : "Please check the name, email and phone number, then save again."}
          </p>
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

        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr] xl:items-start">
          <div className="space-y-6">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">Order history</h2>
                <span className="text-xs text-faint">
                  {customer.orders.length} order{customer.orders.length === 1 ? "" : "s"}
                </span>
              </div>

              {customer.orders.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-muted">
                  No orders yet — this profile was added by hand.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-line bg-surface/70 text-left text-[11px] uppercase tracking-wider text-faint">
                        <th className="px-5 py-3 font-semibold">Order</th>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Total</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {customer.orders.map((order) => (
                        <tr key={order.id} className="align-middle transition hover:bg-surface/50">
                          <td className="px-5 py-3">
                            <Link
                              href={`/admin/orders/${order.id}`}
                              className="font-semibold text-ink transition hover:text-brand"
                            >
                              {order.reference}
                            </Link>
                            <p className="max-w-[260px] truncate text-xs text-faint">
                              {order.items.map((item) => `${item.name} ×${item.qty}`).join(", ") || "—"}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-muted">{formatDate(order.createdAt)}</td>
                          <td className="px-4 py-3 font-semibold text-ink">{formatAED(order.total)}</td>
                          <td className="px-4 py-3">
                            <span className={`badge ${ORDER_STATUS_STYLES[order.status] ?? ""}`}>{order.status}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`badge ${PAYMENT_STATUS_STYLES[order.paymentStatus] ?? ""}`}>
                              {paymentStatusLabel(order.paymentStatus)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="card overflow-hidden">
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">Profile activity</h2>
              </div>
              {activity.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted">Nothing logged for this profile yet.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {activity.map((event) => (
                    <li key={event.id} className="px-5 py-3">
                      <p className="text-sm text-ink-soft">{event.summary}</p>
                      <p className="mt-0.5 text-[11px] text-faint">
                        {event.actorName} · {formatDateTime(event.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="space-y-6">
            <section className="card p-5">
              <h2 className="text-sm font-semibold text-ink">Details</h2>
              <form action={updateCustomer} className="mt-4 space-y-4">
                <input type="hidden" name="id" value={customer.id} />
                <div>
                  <label className="label" htmlFor="c-name">
                    Full name
                  </label>
                  <input id="c-name" name="name" className="field" defaultValue={customer.name} required />
                </div>
                <div>
                  <label className="label" htmlFor="c-email">
                    Email <span className="font-normal text-faint">(optional)</span>
                  </label>
                  <input id="c-email" name="email" type="email" className="field" defaultValue={customer.email} />
                </div>
                <div>
                  <label className="label" htmlFor="c-phone">
                    Phone
                  </label>
                  <input id="c-phone" name="phone" className="field" defaultValue={customer.phone} required />
                </div>
                <div>
                  <label className="label" htmlFor="c-emirate">
                    City / emirate
                  </label>
                  <input id="c-emirate" name="emirate" className="field" defaultValue={customer.emirate ?? ""} />
                </div>
                <div>
                  <label className="label" htmlFor="c-address">
                    Delivery address
                  </label>
                  <textarea
                    id="c-address"
                    name="address"
                    rows={2}
                    className="field resize-y"
                    defaultValue={customer.address ?? ""}
                    placeholder="Street, building, area"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="c-notes">
                    Private notes
                  </label>
                  <textarea
                    id="c-notes"
                    name="notes"
                    rows={3}
                    className="field resize-y"
                    defaultValue={customer.notes ?? ""}
                    placeholder="Only visible in the admin panel — preferences, trade-in history, follow-ups."
                  />
                </div>
                <label className="flex items-start gap-2.5 text-sm text-ink-soft">
                  <input
                    type="checkbox"
                    name="marketingConsent"
                    defaultChecked={customer.marketingConsent}
                    className="mt-0.5 h-4 w-4 rounded border-line accent-[#f10e0e]"
                  />
                  <span>
                    Happy to receive offers and stock alerts
                    <span className="mt-0.5 block text-xs text-faint">
                      Recorded from checkout or set here before any campaign.
                    </span>
                  </span>
                </label>
                <button type="submit" className="btn btn-primary w-full">
                  Save changes
                </button>
              </form>
            </section>

            <section className="card p-5">
              <h2 className="text-sm font-semibold text-ink">Online account</h2>
              {customer.passwordHash ? (
                <>
                  <dl className="mt-2 space-y-1 text-xs text-muted">
                    <div className="flex justify-between gap-3">
                      <dt>Created</dt>
                      <dd className="text-ink">{customer.accountCreatedAt ? formatDateTime(customer.accountCreatedAt) : "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Last sign-in</dt>
                      <dd className="text-ink">{customer.lastLoginAt ? formatDateTime(customer.lastLoginAt) : "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Orders visible in the account</dt>
                      <dd className="text-ink">{customer.orders.filter((order) => order.inAccount).length} of {customer.orders.length}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-xs text-muted">
                    Guest orders matched by phone stay staff-only until the customer adds them with the order reference
                    (My account → Orders). Locked out? Issue a temporary password — it signs them out everywhere.
                  </p>
                  <CustomerPasswordReset customerId={customer.id} />
                </>
              ) : (
                <p className="mt-1.5 text-xs text-muted">
                  No online account yet. When this customer signs up on the shop with the same mobile number or email,
                  this profile becomes their account.
                </p>
              )}
            </section>

            <section className="card p-5">
              <h2 className="text-sm font-semibold text-ink">Danger zone</h2>
              <p className="mt-1.5 text-xs text-muted">
                Deleting removes this profile. Existing orders keep their name, phone and address snapshot.
              </p>
              <form action={deleteCustomer} className="mt-3">
                <input type="hidden" name="id" value={customer.id} />
                <ConfirmButton
                  message={`Delete ${customer.name}? Existing orders stay in the system.`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                  Delete customer
                </ConfirmButton>
              </form>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
