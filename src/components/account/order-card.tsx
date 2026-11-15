import Image from "@/components/image";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon, ReceiptIcon, StoreIcon, TruckIcon, WhatsAppIcon } from "@/components/icons";
import { BuyAgainButton } from "@/components/account/order-actions";
import { formatAccountDate } from "@/components/account/account-shell";
import { accountCopy, fillCopy } from "@/i18n/account-copy";
import { dictionaries } from "@/i18n/copy";
import type { AccountOrder } from "@/lib/account";
import type { TrackingStep } from "@/lib/order-tracking";
import { formatAED } from "@/lib/format";
import { whatsappLink } from "@/lib/site";

type PillOrder = Pick<AccountOrder, "cancelled" | "finished" | "stage">;

export function OrderStatusPill({ order, locale }: { order: PillOrder; locale: "en" | "ar" }) {
  const a = accountCopy(locale);
  const steps = dictionaries[locale].receipt.steps as Record<string, string>;
  const [label, tone] = order.cancelled
    ? [a.cancelled, "bg-zinc-100 text-zinc-600 ring-zinc-200"]
    : order.finished
      ? [steps[order.stage], "bg-emerald-50 text-emerald-700 ring-emerald-200"]
      : [steps[order.stage], "bg-amber-50 text-amber-800 ring-amber-200"];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${tone}`}>
      {order.finished ? (
        <CheckIcon className="h-3.5 w-3.5" />
      ) : (
        !order.cancelled && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" aria-hidden="true" />
      )}
      {label}
    </span>
  );
}

/**
 * The order's steps as a stepper: across on wider screens, down on phones
 * when `vertical` is set (the order page), always across when compact.
 */
export function OrderTimeline({
  steps,
  locale,
  vertical = false,
}: {
  steps: TrackingStep[];
  locale: "en" | "ar";
  vertical?: boolean;
}) {
  const labels = dictionaries[locale].receipt.steps as Record<string, string>;
  return (
    <ol className={vertical ? "flex flex-col gap-0 sm:flex-row" : "flex"}>
      {steps.map((step, index) => {
        const last = index === steps.length - 1;
        const reached = step.done;
        const nextDone = steps[index + 1]?.done ?? false;
        return (
          <li
            key={step.key}
            aria-current={step.current ? "step" : undefined}
            className={`relative flex flex-1 ${vertical ? "gap-3 pb-5 last:pb-0 sm:flex-col sm:items-center sm:gap-2 sm:pb-0 sm:text-center" : "flex-col items-center gap-1.5 text-center"}`}
          >
            {!last && (
              <span
                aria-hidden="true"
                className={`absolute ${
                  vertical
                    ? "start-[13px] top-7 h-[calc(100%-28px)] w-0.5 sm:start-[calc(50%+18px)] sm:top-[13px] sm:h-0.5 sm:w-[calc(100%-36px)]"
                    : "start-[calc(50%+16px)] top-[13px] h-0.5 w-[calc(100%-32px)]"
                } ${nextDone ? "bg-deal" : "bg-line"}`}
              />
            )}
            <span
              className={`relative grid h-7 w-7 shrink-0 place-items-center rounded-full ring-1 transition ${
                reached
                  ? step.current && !last
                    ? "bg-brand text-white ring-brand"
                    : "bg-deal text-white ring-deal"
                  : "bg-white text-faint ring-line"
              }`}
            >
              {reached ? (
                step.current && !last ? (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                ) : (
                  <CheckIcon className="h-3.5 w-3.5" />
                )
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-line" />
              )}
            </span>
            <span
              className={`text-[11px] leading-tight sm:text-xs ${vertical ? "pt-1 sm:pt-0" : ""} ${
                step.current ? "font-semibold text-ink" : reached ? "text-ink-soft" : "text-faint"
              }`}
            >
              {labels[step.key]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** One order in My account: status, what was bought, total and what you can do next. */
export function OrderCard({ order, locale, compact = false }: { order: AccountOrder; locale: "en" | "ar"; compact?: boolean }) {
  const a = accountCopy(locale);
  const units = order.items.reduce((sum, item) => sum + item.qty, 0);
  const again = order.items
    .filter((item) => item.available && item.slug)
    .map((item) => ({ slug: item.slug!, qty: Math.min(item.qty, item.stock) }));
  const shown = compact ? order.items.slice(0, 3) : order.items;

  return (
    <article className="card overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-surface/60 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <Link href={order.detailPath} className="font-mono font-semibold text-ink hover:text-brand" dir="ltr">
            {order.reference}
          </Link>
          <span className="text-faint">·</span>
          <span className="text-muted">{fillCopy(a.placedOn, { date: formatAccountDate(order.createdAt, locale) })}</span>
          <span className="inline-flex items-center gap-1 text-muted">
            {order.fulfillment === "pickup" ? <StoreIcon className="h-3.5 w-3.5" /> : <TruckIcon className="h-3.5 w-3.5" />}
            {order.fulfillment === "pickup" ? a.pickupAt : a.deliveryTo}
          </span>
        </div>
        <OrderStatusPill order={order} locale={locale} />
      </header>

      {!order.cancelled && (
        <div className="h-1 bg-line" aria-hidden="true">
          <div
            className={`h-full transition-[width] duration-700 ${order.finished ? "bg-deal" : "bg-brand"}`}
            style={{ width: `${Math.max(8, Math.round(order.progress * 100))}%` }}
          />
        </div>
      )}

      <ul className="divide-y divide-line px-4 sm:px-5">
        {shown.map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-3">
            <span className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-md bg-white ring-1 ring-line">
              {item.image ? (
                <Image src={item.image} alt="" fill sizes="56px" className="object-contain p-1" />
              ) : (
                <span className="text-[10px] text-faint">—</span>
              )}
            </span>
            <div className="min-w-0 flex-1">
              {item.slug && item.available ? (
                <Link href={`${locale === "ar" ? "/ar" : ""}/products/${item.slug}`} className="line-clamp-2 text-sm font-medium text-ink hover:text-brand">
                  {item.name}
                </Link>
              ) : (
                <p className="line-clamp-2 text-sm font-medium text-ink">{item.name}</p>
              )}
              <p className="mt-0.5 text-xs text-muted">
                {item.qty} × {formatAED(item.price)}
              </p>
            </div>
          </li>
        ))}
        {compact && order.items.length > shown.length && (
          <li className="py-2 text-xs text-muted">+{order.items.length - shown.length}</li>
        )}
      </ul>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-5">
        <p className="text-sm">
          <span className="text-muted">
            {a.total} · {fillCopy(a.itemsCount, { n: units })}
          </span>{" "}
          <strong className="text-base text-ink">{formatAED(order.total - order.refundedAmount)}</strong>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {!compact && (
            <a
              href={whatsappLink(fillCopy(a.askAboutOrder, { reference: order.reference }))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline h-9 px-3 text-[13px]"
            >
              <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
              {a.ask}
            </a>
          )}
          {!compact && again.length > 0 && <BuyAgainButton lines={again} />}
          {!compact && (
            <Link href={order.receiptPath} className="btn btn-outline h-9 px-3 text-[13px]">
              <ReceiptIcon className="h-4 w-4" />
              {a.receipt}
            </Link>
          )}
          <Link href={order.detailPath} className="btn btn-primary h-9 px-3 text-[13px]">
            {a.viewOrder}
            <ArrowRightIcon className="h-4 w-4 rtl:-scale-x-100" />
          </Link>
        </div>
      </footer>
    </article>
  );
}
