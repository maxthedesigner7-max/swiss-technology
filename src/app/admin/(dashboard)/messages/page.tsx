import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "@/components/admin/form-controls";
import { MailIcon, PhoneIcon, SearchIcon, TrashIcon } from "@/components/icons";
import { BULK_SUBJECT_PREFIX, isBulkSubject } from "@/lib/bulk-orders";
import { deleteMessage, toggleMessageRead } from "@/lib/actions/messages";
import { containsText, prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Messages — Admin" };

type SearchParams = { q?: string; filter?: string };

export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePermission("messages");
  const { q, filter } = await searchParams;
  const unreadOnly = filter === "unread";
  const bulkOnly = filter === "bulk";
  const bulkWhere = { subject: { startsWith: BULK_SUBJECT_PREFIX } };

  const where: Record<string, unknown> = {};
  if (unreadOnly) where.read = false;
  if (bulkOnly) Object.assign(where, bulkWhere);
  if (q) {
    where.OR = [
      { name: containsText(q) },
      { email: containsText(q) },
      { phone: containsText(q) },
      { subject: containsText(q) },
      { body: containsText(q) },
    ];
  }

  const [messages, total, unread, bulk] = await Promise.all([
    prisma.message.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.message.count(),
    prisma.message.count({ where: { read: false } }),
    prisma.message.count({ where: bulkWhere }),
  ]);

  const productIds = [...new Set(messages.map((m) => m.productId).filter((id): id is string => Boolean(id)))];
  const products = productIds.length
    ? await prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true, slug: true } })
    : [];
  const productById = new Map(products.map((product) => [product.id, product]));

  const tabs = [
    { key: "", label: "All", count: total },
    { key: "unread", label: "Unread", count: unread },
    { key: "bulk", label: "Bulk orders", count: bulk },
  ];

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-bold tracking-tight text-ink">Messages</h1>
          <p className="mt-1 text-sm text-muted">
            {total} message{total === 1 ? "" : "s"} · {unread} unread.
          </p>
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1">
            {tabs.map((tab) => {
              const params = new URLSearchParams();
              if (tab.key) params.set("filter", tab.key);
              if (q) params.set("q", q);
              const href = params.toString() ? `/admin/messages?${params}` : "/admin/messages";
              const active = (filter ?? "") === tab.key;
              return (
                <Link
                  key={tab.key || "all"}
                  href={href}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active ? "bg-ink text-white" : "text-muted hover:text-ink"
                  }`}
                >
                  {tab.label} <span className={active ? "text-white/60" : "text-faint"}>{tab.count}</span>
                </Link>
              );
            })}
          </div>

          <form action="/admin/messages" className="relative w-full sm:max-w-xs">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search messages…"
              className="field pl-9"
            />
            {(unreadOnly || bulkOnly) && <input type="hidden" name="filter" value={filter} />}
          </form>
        </div>

        {messages.length === 0 ? (
          <div className="card px-6 py-16 text-center">
            <p className="text-sm font-semibold text-ink">No messages found</p>
            <p className="mt-1 text-sm text-muted">
              {q || unreadOnly || bulkOnly ? "Try a different search or filter." : "Enquiries from the contact form will appear here."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((message) => {
              const product = message.productId ? productById.get(message.productId) : undefined;
              return (
                <article
                  key={message.id}
                  className={`card overflow-hidden ${message.read ? "" : "border-brand/30 ring-1 ring-brand/10"}`}
                >
                  <div className="flex flex-col gap-3 border-b border-line bg-surface/50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${message.read ? "bg-line" : "bg-brand"}`}
                        aria-hidden="true"
                      />
                      <p className="truncate text-sm font-semibold text-ink">{message.name}</p>
                      {!message.read && <span className="badge bg-brand/10 text-brand">New</span>}
                      {isBulkSubject(message.subject) && (
                        <span className="badge bg-violet-50 text-violet-700 ring-1 ring-violet-200">Bulk order</span>
                      )}
                      <span className="shrink-0 text-xs text-faint">{formatDateTime(message.createdAt)}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <form action={toggleMessageRead}>
                        <input type="hidden" name="id" value={message.id} />
                        <button
                          type="submit"
                          className="rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink-soft transition hover:border-ink/20 hover:text-ink"
                        >
                          Mark as {message.read ? "unread" : "read"}
                        </button>
                      </form>
                      <form action={deleteMessage}>
                        <input type="hidden" name="id" value={message.id} />
                        <ConfirmButton
                          message={`Delete the message from ${message.name}? This cannot be undone.`}
                          className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-red-50 hover:text-red-600"
                          title="Delete message"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </ConfirmButton>
                      </form>
                    </div>
                  </div>

                  <div className="px-5 py-4">
                    {message.subject && <p className="mb-1.5 text-sm font-semibold text-ink">{message.subject}</p>}
                    <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">{message.body}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line pt-3 text-xs">
                      {message.email && (
                        <a href={`mailto:${message.email}`} className="flex items-center gap-1.5 text-muted hover:text-brand">
                          <MailIcon className="h-3.5 w-3.5" />
                          {message.email}
                        </a>
                      )}
                      {message.phone && (
                        <a href={`tel:${message.phone}`} className="flex items-center gap-1.5 text-muted hover:text-brand">
                          <PhoneIcon className="h-3.5 w-3.5" />
                          {message.phone}
                        </a>
                      )}
                      {product && (
                        <Link href={`/products/${product.slug}`} className="text-muted hover:text-brand">
                          About: {product.name}
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
