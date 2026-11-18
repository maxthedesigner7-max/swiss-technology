import Image from "@/components/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckIcon, WhatsAppIcon } from "@/components/icons";
import { PrintReceiptButton } from "@/components/print-receipt-button";
import { dictionaries, type Locale } from "@/i18n/copy";
import { prisma } from "@/lib/db";
import { formatAED, ltr } from "@/lib/format";
import { orderTracking } from "@/lib/order-tracking";
import { receiptKeyMatches } from "@/lib/receipt";
import { getStoreSettings } from "@/lib/settings";
import { cityName, whatsappLink } from "@/lib/site";
import { vatRatePercent } from "@/lib/store-config";

function formatOrderDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-AE" : "en-AE", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Dubai",
    numberingSystem: "latn",
  }).format(date);
}

/**
 * The customer's own order page: live status, the receipt, and a button to
 * save it as a PDF. Reached by the private link from checkout / email, or via
 * the Track order page.
 */
export async function OrderReceipt({
  reference,
  receiptKey,
  locale,
}: {
  reference: string;
  receiptKey: string | undefined;
  locale: Locale;
}) {
  // Check the key before touching the database, so guessing costs nothing.
  if (!receiptKeyMatches(reference, receiptKey)) notFound();

  const [order, settings] = await Promise.all([
    prisma.order.findUnique({
      where: { reference },
      select: {
        reference: true,
        customer: true,
        email: true,
        phone: true,
        emirate: true,
        address: true,
        notes: true,
        fulfillment: true,
        paymentMethod: true,
        paymentStatus: true,
        fulfilmentStatus: true,
        status: true,
        subtotal: true,
        deliveryFee: true,
        discountCode: true,
        discountAmount: true,
        refundedAmount: true,
        total: true,
        createdAt: true,
        items: { select: { id: true, name: true, qty: true, price: true } },
      },
    }),
    getStoreSettings(),
  ]);
  if (!order) notFound();

  const copy = dictionaries[locale];
  const t = copy.receipt;
  const base = copy.base;
  const tracking = orderTracking(order);
  const unitCount = order.items.reduce((sum, item) => sum + item.qty, 0);
  const paymentMethods = t.paymentMethods as Record<string, string>;
  const paymentStatuses = t.paymentStatuses as Record<string, string>;
  const fill = (text: string) =>
    text.replace("{phone}", ltr(settings.phone)).replace("{reference}", ltr(order.reference));

  return (
    <div className="container-page py-10 print:py-0">
      <div className="mx-auto max-w-3xl">
        {/* Actions — not printed */}
        <div className="mb-5 flex flex-col gap-3 print:hidden sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">{t.bookmark}</p>
          <div className="flex flex-wrap gap-2">
            <PrintReceiptButton label={t.download} className="flex-1 sm:flex-none" />
          </div>
        </div>

        {/* Status */}
        <section className="card p-5 print:hidden sm:p-6">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-faint rtl:tracking-normal">{t.status}</h2>
          {tracking.cancelled ? (
            <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm">
              <p className="font-semibold text-ink">{t.cancelled}</p>
              <p className="mt-1 text-muted">{fill(t.cancelledHint)}</p>
            </div>
          ) : (
            <ol
              className={`mt-4 grid grid-cols-1 gap-3 ${tracking.steps.length === 4 ? "sm:grid-cols-4" : "sm:grid-cols-5"}`}
            >
              {tracking.steps.map((step) => (
                <li key={step.key} className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ring-1 ${
                      step.done
                        ? step.current
                          ? "bg-brand text-white ring-brand"
                          : "bg-emerald-50 text-emerald-600 ring-emerald-200"
                        : "bg-white text-faint ring-line"
                    }`}
                  >
                    {step.done ? <CheckIcon className="h-4 w-4" /> : <span className="h-2 w-2 rounded-full bg-line" />}
                  </span>
                  <span
                    className={`text-sm ${step.current ? "font-semibold text-ink" : step.done ? "text-ink-soft" : "text-faint"}`}
                  >
                    {t.steps[step.key]}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Receipt — this is what prints */}
        <article className="card mt-4 p-5 sm:p-8 print:mt-0 print:border-0 print:p-0 print:shadow-none">
          <header className="flex flex-col gap-5 border-b-2 border-ink pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <Image src="/logo-wordmark.png" alt={settings.storeName} width={180} height={48} className="h-10 w-auto" />
              <p className="mt-3 text-xs leading-relaxed text-muted">
                {settings.street}
                <br />
                {cityName(settings.city, locale)}, {settings.country}
                <br />
                <span dir="ltr">{settings.phone}</span> · {settings.email}
              </p>
            </div>
            <div className="sm:text-end">
              <h1 className="text-2xl font-bold tracking-tight text-ink">{t.title}</h1>
              <p className="mt-1 font-mono text-base font-semibold text-ink" dir="ltr">
                {order.reference}
              </p>
              <p className="mt-1 text-xs text-muted">
                {t.placedOn.replace("{date}", formatOrderDate(order.createdAt, locale))}
              </p>
              {tracking.cancelled && (
                <p className="mt-2 inline-block rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-700">
                  {t.cancelled}
                </p>
              )}
            </div>
          </header>

          <section className="grid grid-cols-1 gap-5 border-b border-line py-5 sm:grid-cols-2">
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-faint rtl:tracking-normal">{t.customer}</h2>
              <p className="mt-2 text-sm font-semibold text-ink">{order.customer}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                <span dir="ltr">{order.phone}</span>
                {order.email && (
                  <>
                    <br />
                    {order.email}
                  </>
                )}
              </p>
            </div>
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-faint rtl:tracking-normal">
                {order.fulfillment === "pickup" ? copy.checkout.pickup : copy.checkout.deliveryAddress}
              </h2>
              <p className="mt-2 text-sm text-ink">
                {order.fulfillment === "pickup"
                  ? `${settings.storeName}, ${settings.street}, ${cityName(settings.city, locale)}`
                  : `${order.address ?? "—"}${order.emirate ? `, ${order.emirate}` : ""}`}
              </p>
              <p className="mt-2 text-xs text-muted">
                {t.payment}: {paymentMethods[order.paymentMethod] ?? order.paymentMethod}
              </p>
              <p className="text-xs text-muted">
                {t.paymentStatus}: {paymentStatuses[order.paymentStatus] ?? order.paymentStatus}
              </p>
            </div>
          </section>

          <div>
            <div className="flex justify-between gap-4 border-b border-line py-2.5 text-[11px] font-semibold uppercase tracking-wider text-faint rtl:tracking-normal">
              <span>{t.items}</span>
              <span>{t.amount}</span>
            </div>
            <ul className="divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-ink [overflow-wrap:anywhere]">{item.name}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {t.qty} {item.qty} × {formatAED(item.price)}
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold text-ink">{formatAED(item.price * item.qty)}</p>
                </li>
              ))}
            </ul>
          </div>

          <section className="mt-4 flex justify-end border-t border-line pt-4">
            <dl className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">
                  {copy.checkout.subtotal} ({unitCount})
                </dt>
                <dd className="font-medium text-ink">{formatAED(order.subtotal)}</dd>
              </div>
              {order.fulfillment !== "pickup" && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">{copy.checkout.delivery}</dt>
                  <dd className="font-medium text-ink">
                    {order.deliveryFee === 0 ? copy.checkout.free : formatAED(order.deliveryFee)}
                  </dd>
                </div>
              )}
              {order.discountAmount > 0 && (
                <div className="flex justify-between gap-4 text-emerald-700">
                  <dt>
                    {copy.checkout.discount}
                    {order.discountCode ? ` (${order.discountCode})` : ""}
                  </dt>
                  <dd className="font-medium">−{formatAED(order.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4 border-t border-line pt-2 text-base">
                <dt className="font-semibold text-ink">{copy.checkout.total}</dt>
                <dd className="font-bold text-ink">{formatAED(order.total)}</dd>
              </div>
              {order.refundedAmount > 0 && (
                <>
                  <div className="flex justify-between gap-4 text-violet-700">
                    <dt>{t.refunded}</dt>
                    <dd className="font-medium">−{formatAED(order.refundedAmount)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-semibold text-ink">{t.totalPaidAfterRefund}</dt>
                    <dd className="font-bold text-ink">{formatAED(order.total - order.refundedAmount)}</dd>
                  </div>
                </>
              )}
            </dl>
          </section>

          {order.notes && (
            <section className="mt-5 border-t border-line pt-4">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-faint rtl:tracking-normal">
                {copy.checkout.yourNote}
              </h2>
              <p className="mt-1 whitespace-pre-line text-sm text-muted">{order.notes}</p>
            </section>
          )}

          <footer className="mt-6 border-t border-line pt-4 text-[11px] leading-relaxed text-faint">
            <p>{t.vatNote.replace("{vat}", vatRatePercent(settings.vatRate))}</p>
            <p className="mt-1">{fill(t.questions)}</p>
          </footer>
        </article>

        <div className="mt-5 flex flex-col gap-2.5 print:hidden sm:flex-row">
          <a
            href={whatsappLink(
              t.whatsappMessage.replace("{store}", settings.storeName).replace("{reference}", order.reference),
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp flex-1"
          >
            <WhatsAppIcon className="h-[18px] w-[18px]" />
            {t.askOnWhatsapp}
          </a>
          <Link href={`${base}/track`} className="btn btn-outline flex-1">
            {t.trackAnother}
          </Link>
        </div>
        <p className="mt-3 text-center text-xs text-muted print:hidden">{t.downloadHint}</p>
      </div>
    </div>
  );
}
