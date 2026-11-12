"use client";

import Image from "@/components/image";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState, useTransition } from "react";
import {
  ArrowRightIcon,
  CartIcon,
  CheckIcon,
  CreditCardIcon,
  MapPinIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  StoreIcon,
  TruckIcon,
  WhatsAppIcon,
} from "@/components/icons";
import {
  placeOrder,
  type CheckoutState,
} from "@/lib/actions/checkout";
import { previewDiscount, type DiscountPreviewState } from "@/lib/actions/discounts";
import { formatAED } from "@/lib/format";
import {
  deliveryFeeForStore,
  enabledFulfillmentOptions,
  paymentOptionsFor,
  type StoreSettings,
} from "@/lib/store-config";
import {
  cityName,
  MAPS_DIRECTIONS_URL,
  paymentLabel,
  SITE,
  whatsappLink,
} from "@/lib/site";
import { useCart } from "@/lib/use-cart";
import { useCopy } from "@/i18n/provider";
import { FIELD_LIMITS } from "@/lib/form-limits";
import { useProductsBySlugs } from "@/lib/use-products-by-slugs";

function ChoiceCard({
  name,
  value,
  checked,
  onChange,
  title,
  description,
  icon: Icon,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
        checked ? "border-brand bg-brand/5 ring-1 ring-brand/20" : "border-line bg-white hover:border-faint"
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="mt-1 h-4 w-4 shrink-0 accent-[#f10e0e]"
      />
      <span className="flex min-w-0 gap-2.5">
        <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <span>
          <span className="block text-sm font-semibold text-ink">{title}</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-muted">{description}</span>
        </span>
      </span>
    </label>
  );
}

export function CheckoutForm({ settings }: { settings: StoreSettings }) {
  const copy = useCopy();
  const base = copy.base;
  const { lines, ready, clear } = useCart();
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, null);
  const fulfillmentOptions = enabledFulfillmentOptions(settings);
  // Pickup is the default; door delivery is something the customer opts into.
  const [fulfillment, setFulfillment] = useState<string>(
    fulfillmentOptions.find((option) => option.value === "pickup")?.value ?? fulfillmentOptions[0].value,
  );
  // Cash on delivery only shows for delivery, pay-in-store only for pickup.
  const paymentOptions = paymentOptionsFor(settings, fulfillment);
  const [paymentChoice, setPaymentChoice] = useState<string>("");
  const paymentMethod = paymentOptions.some((option) => option.value === paymentChoice)
    ? paymentChoice
    : (paymentOptions[0]?.value ?? "");
  const [discountCode, setDiscountCode] = useState(
    state && !state.ok ? (state.values?.discountCode ?? "") : "",
  );
  const [discountPreview, setDiscountPreview] = useState<DiscountPreviewState>(null);
  const [checkingCode, startCheckingCode] = useTransition();
  const clearedRef = useRef<string | null>(null);

  const success = state?.ok ? state.order : null;
  const values = state && !state.ok ? state.values : undefined;

  const { products, loading } = useProductsBySlugs(
    lines.map((line) => line.slug).join(","),
    ready && !success,
  );

  useEffect(() => {
    if (success && clearedRef.current !== success.reference) {
      clearedRef.current = success.reference;
      clear();
    }
  }, [success, clear]);

  if (success) {
    return (
      <div className="container-page py-12">
        <div className="mx-auto max-w-2xl">
          <div className="text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
              <CheckIcon className="h-7 w-7" />
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink">{copy.checkout.orderPlaced}</h1>
            <p className="mt-2 text-sm text-muted">
              {copy.checkout.thanks.replace("{name}", success.customer.split(" ")[0])}
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 font-mono text-sm font-semibold text-ink ring-1 ring-line">
              {copy.checkout.reference}: {success.reference}
            </p>
          </div>

          <div className="card mt-8 overflow-hidden">
            <div className="border-b border-line bg-surface/60 px-5 py-3">
              <h2 className="text-sm font-semibold text-ink">{copy.checkout.yourOrder}</h2>
            </div>
            <ul className="divide-y divide-line px-5">
              {success.items.map((item) => (
                <li key={`${item.name}-${item.price}`} className="flex items-center justify-between gap-3 py-3">
                  <p className="text-sm text-ink">
                    {item.name}
                    {item.qty > 1 ? ` × ${item.qty}` : ""}
                  </p>
                  <p className="shrink-0 text-sm font-semibold text-ink">{formatAED(item.price * item.qty)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line px-5 py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">{copy.checkout.subtotal}</dt>
                <dd className="font-medium text-ink">{formatAED(success.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">{copy.checkout.delivery}</dt>
                <dd className="font-medium text-ink">
                  {success.deliveryFee === 0 ? copy.checkout.free : formatAED(success.deliveryFee)}
                </dd>
              </div>
              {success.discountCode && success.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount ({success.discountCode})</dt>
                  <dd className="font-medium">−{formatAED(success.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-line pt-2 text-base">
                <dt className="font-semibold text-ink">{copy.checkout.total}</dt>
                <dd className="font-bold text-ink">{formatAED(success.total)}</dd>
              </div>
            </dl>
          </div>

          <div className="card mt-4 grid gap-4 p-5 text-sm sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">{copy.checkout.contact}</p>
              <p className="mt-1 font-medium text-ink">{success.customer}</p>
              <p className="text-muted">{success.phone}</p>
              {success.email && <p className="text-muted">{success.email}</p>}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">
                {success.fulfillment === "pickup" ? copy.checkout.pickup : copy.checkout.deliveryAddress}
              </p>
              {success.fulfillment === "pickup" ? (
                <>
                  <p className="mt-1 text-muted">
                    {settings.street}, {cityName(settings.city, copy.locale)}
                  </p>
                  <a
                    href={MAPS_DIRECTIONS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    <MapPinIcon className="h-3.5 w-3.5" />
                    {copy.home.directions}
                  </a>
                </>
              ) : (
                <p className="mt-1 text-muted">
                  {success.address}
                  {success.emirate ? `, ${success.emirate}` : ""}
                </p>
              )}
              <p className="mt-1 text-muted">
                Payment: {paymentLabel(success.paymentMethod)}
              </p>
            </div>
            {success.notes && (
              <div className="sm:col-span-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">{copy.checkout.yourNote}</p>
                <p className="mt-1 whitespace-pre-line text-muted">{success.notes}</p>
              </div>
            )}
          </div>

          <div className="card mt-4 flex flex-col gap-3 border-brand/30 bg-brand/5 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm">
              {success.emailed && success.email && (
                <p className="font-medium text-ink">{copy.checkout.emailSent.replace("{email}", success.email)}</p>
              )}
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{copy.checkout.keepLink}</p>
            </div>
            <Link href={success.receiptPath} className="btn btn-primary shrink-0">
              <ReceiptIcon className="h-4 w-4" />
              {copy.checkout.viewReceipt}
            </Link>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <a
              href={whatsappLink(
                copy.checkout.whatsappMessage
                  .replace("{store}", settings.storeName)
                  .replace("{reference}", success.reference)
                  .replace("{url}", success.receiptUrl),
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp flex-1"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              {copy.checkout.confirmWhatsapp}
            </a>
            <Link href={`${base}/shop`} className="btn btn-outline flex-1">
              {copy.checkout.continueShopping}
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>

          <p className="mt-5 text-center text-xs text-muted">
            Keep your reference handy. Our team is at {settings.phone} if you need anything.
          </p>
        </div>
      </div>
    );
  }

  if (!ready || loading) {
    return (
      <div className="container-page py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="h-96 animate-pulse rounded-2xl border border-line bg-surface" />
          <div className="h-72 animate-pulse rounded-2xl border border-line bg-surface" />
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="container-page py-16">
        <div className="grid place-items-center rounded-3xl border border-dashed border-line bg-gradient-to-b from-surface to-white px-6 py-20 text-center">
          <span className="animate-float grid h-14 w-14 place-items-center rounded-2xl bg-white text-brand shadow-lg shadow-ink/10 ring-1 ring-line">
            <CartIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-ink">{copy.checkout.nothingToCheckout}</h2>
          <p className="mt-1 max-w-sm text-sm text-muted">{copy.checkout.addFirst}</p>
          <Link href={`${base}/shop`} className="btn btn-primary mt-5">
            {copy.checkout.browseDevices}
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const rows = lines
    .map((line) => ({ ...line, product: products.find((product) => product.slug === line.slug) }))
    .filter((row): row is typeof row & { product: NonNullable<typeof row.product> } => Boolean(row.product));
  const subtotal = rows.reduce((sum, row) => sum + row.product.price * row.qty, 0);
  const deliveryFee = deliveryFeeForStore(subtotal, fulfillment, settings);
  const appliedDiscount = discountPreview?.ok ? discountPreview : null;
  const total = Math.max(0, subtotal + deliveryFee - (appliedDiscount?.amount ?? 0));
  const missingItems = rows.length < lines.length;

  const applyDiscountCode = () => {
    const code = discountCode.trim();
    if (!code) {
      setDiscountPreview({ ok: false, message: copy.checkout.enterDiscountCode });
      return;
    }
    startCheckingCode(async () => {
      const result = await previewDiscount({ code, subtotal, deliveryFee, fulfillment, locale: copy.locale });
      setDiscountPreview(result);
    });
  };

  return (
    <div className="container-page py-10">
      {/* Submitted by hand rather than via `action`, so React doesn't reset the
          form after an error: a reset would flip the delivery/payment radios
          back to their first-render choice while the screen still shows the
          customer's pick, and the retry would go out as the wrong order. */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          startTransition(() => action(formData));
        }}
        className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start"
      >
        <input type="hidden" name="items" value={JSON.stringify(lines)} />
        <input type="hidden" name="locale" value={copy.locale} />

        <div className="space-y-4">
          <section className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">{copy.checkout.contactDetails}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="checkout-name">
                  {copy.checkout.fullName}
                </label>
                <input
                  id="checkout-name"
                  maxLength={FIELD_LIMITS.name}
                  name="name"
                  className="field"
                  autoComplete="name"
                  defaultValue={values?.name}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="checkout-phone">
                  {copy.checkout.phone}
                </label>
                <input
                  id="checkout-phone"
                  maxLength={FIELD_LIMITS.phone}
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  className="field"
                  autoComplete="tel"
                  placeholder={copy.checkout.phonePlaceholder}
                  defaultValue={values?.phone}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="checkout-email">
                  {copy.checkout.email} <span className="font-normal text-faint">{copy.checkout.optional}</span>
                </label>
                <input
                  id="checkout-email"
                  maxLength={FIELD_LIMITS.email}
                  name="email"
                  type="email"
                  className="field"
                  autoComplete="email"
                  placeholder={copy.checkout.emailPlaceholder}
                  defaultValue={values?.email}
                />
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">
              {settings.deliveryEnabled ? copy.checkout.deliveryOrPickup : copy.checkout.pickupOnly}
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {fulfillmentOptions.map((option) => (
                <ChoiceCard
                  key={option.value}
                  name="fulfillment"
                  value={option.value}
                  checked={fulfillment === option.value}
                  onChange={() => {
                    setFulfillment(option.value);
                    setDiscountPreview(null);
                  }}
                  title={option.value === "delivery" ? copy.checkout.deliveryTitle : copy.checkout.pickupTitle}
                  description={
                    option.value === "delivery"
                      ? settings.freeDeliveryOver > 0
                        ? copy.checkout.deliveryFreeOver.replace("{amount}", formatAED(settings.freeDeliveryOver))
                        : settings.deliveryFee > 0
                          ? copy.checkout.deliveryFee.replace("{amount}", formatAED(settings.deliveryFee))
                          : copy.checkout.freeDeliveryUae
                      : copy.checkout.freePickup.replace("{city}", cityName(settings.city, copy.locale))
                  }
                  icon={option.value === "delivery" ? TruckIcon : StoreIcon}
                />
              ))}
            </div>

            {fulfillment === "delivery" ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="checkout-address">
                    {copy.checkout.streetAddress}
                  </label>
                  <input
                    id="checkout-address"
                    maxLength={FIELD_LIMITS.address}
                    name="address"
                    className="field"
                    autoComplete="street-address"
                    placeholder={copy.checkout.addressPlaceholder}
                    defaultValue={values?.address}
                    required
                  />
                </div>
                <div>
                  <label className="label" htmlFor="checkout-emirate">
                    {copy.checkout.cityEmirate}
                  </label>
                  <input
                    id="checkout-emirate"
                    maxLength={FIELD_LIMITS.emirate}
                    name="emirate"
                    className="field"
                    autoComplete="address-level1"
                    placeholder={copy.checkout.emiratePlaceholder}
                    defaultValue={values?.emirate}
                    required
                  />
                </div>
                <div>
                  <label className="label" htmlFor="checkout-notes">
                    {copy.checkout.notes} <span className="font-normal text-faint">{copy.checkout.optional}</span>
                  </label>
                  <input
                    id="checkout-notes"
                    maxLength={FIELD_LIMITS.notes}
                    name="notes"
                    className="field"
                    placeholder={copy.checkout.notesPlaceholder}
                    defaultValue={values?.notes}
                  />
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <input type="hidden" name="address" value="" />
                <input type="hidden" name="emirate" value={settings.city} />
                <div className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">
                  <p className="font-semibold text-ink">
                    {settings.street}, {cityName(settings.city, copy.locale)}
                  </p>
                  <p className="mt-1">
                    {SITE.hours.map((slot) => `${slot.days}: ${slot.time}`).join(" · ")}
                  </p>
                  <a
                    href={MAPS_DIRECTIONS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    <MapPinIcon className="h-3.5 w-3.5" />
                    {copy.home.directions}
                  </a>
                </div>
                <div>
                  <label className="label" htmlFor="checkout-notes-pickup">
                    {copy.checkout.notes} <span className="font-normal text-faint">{copy.checkout.optional}</span>
                  </label>
                  <input
                    id="checkout-notes-pickup"
                    maxLength={FIELD_LIMITS.notes}
                    name="notes"
                    className="field"
                    placeholder={copy.checkout.pickupNotesPlaceholder}
                    defaultValue={values?.notes}
                  />
                </div>
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">{copy.checkout.paymentMethod}</h2>
            <div className="mt-4 grid gap-3">
              {paymentOptions.map((option) => (
                <ChoiceCard
                  key={option.value}
                  name="paymentMethod"
                  value={option.value}
                  checked={paymentMethod === option.value}
                  onChange={() => setPaymentChoice(option.value)}
                  title={
                    (copy.paymentMethods as Record<string, string>)[option.value] ?? option.label
                  }
                  description={
                    option.value === "cash-on-delivery"
                      ? copy.checkout.payCourier
                      : option.value === "pay-in-store"
                        ? copy.checkout.payInStore.replace("{city}", cityName(settings.city, copy.locale))
                        : copy.checkout.bankDetails
                  }
                  icon={CreditCardIcon}
                />
              ))}
            </div>
            {paymentOptions.length === 0 && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
                {copy.checkout.noPaymentMethods}
              </p>
            )}
            <p className="mt-3 text-xs text-muted">
              {copy.checkout.noOnlinePayment}
            </p>
          </section>
        </div>

        <aside className="card sticky top-[86px] overflow-hidden">
          <div className="border-b border-line bg-surface/60 px-5 py-3">
            <h2 className="text-sm font-semibold text-ink">{copy.checkout.orderSummary}</h2>
          </div>

          <ul className="divide-y divide-line px-5">
            {rows.map((row) => {
              const image = row.product.images?.[0];
              return (
                <li key={row.slug} className="flex items-center gap-3 py-3">
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                    {image && <Image src={image} alt="" fill sizes="48px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-ink">{row.product.name}</span>
                    <span className="block text-[11px] text-faint">{copy.checkout.qty.replace("{n}", String(row.qty))}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-ink">
                    {formatAED(row.product.price * row.qty)}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="border-t border-line px-5 py-4">
            <label className="label" htmlFor="checkout-discount">
              {copy.checkout.discountCode}
            </label>
            <div className="flex gap-2">
              <input
                id="checkout-discount"
                name="discountCode"
                value={discountCode}
                onChange={(event) => {
                  setDiscountCode(event.target.value.toUpperCase());
                  setDiscountPreview(null);
                }}
                className="field font-mono uppercase"
                placeholder={copy.checkout.enterCode}
                autoComplete="off"
              />
              <button
                type="button"
                onClick={applyDiscountCode}
                className="btn btn-outline shrink-0"
                disabled={checkingCode || !discountCode.trim()}
              >
                {checkingCode ? copy.checkout.checking : copy.checkout.apply}
              </button>
            </div>
            {discountPreview?.ok && (
              <p className="mt-2 text-xs font-medium text-emerald-700">
                {discountPreview.label} · {copy.checkout.saving.replace("{amount}", formatAED(discountPreview.amount))}
              </p>
            )}
            {discountPreview && !discountPreview.ok && (
              <p role="alert" className="mt-2 text-xs text-red-600">{discountPreview.message}</p>
            )}
          </div>

          <dl className="space-y-2 border-t border-line px-5 py-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">{copy.checkout.subtotal}</dt>
              <dd className="font-semibold text-ink">{formatAED(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">{fulfillment === "pickup" ? copy.checkout.pickup : copy.checkout.delivery}</dt>
              <dd className="font-semibold text-ink">
                {deliveryFee === 0 ? copy.checkout.free : formatAED(deliveryFee)}
              </dd>
            </div>
            {appliedDiscount && (
              <div className="flex justify-between text-emerald-700">
                <dt>{copy.checkout.discount}</dt>
                <dd className="font-semibold">−{formatAED(appliedDiscount.amount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-2 text-base">
              <dt className="font-semibold text-ink">{copy.checkout.total}</dt>
              <dd className="font-bold text-ink">{formatAED(total)}</dd>
            </div>
          </dl>

          {missingItems && (
            <p className="mx-5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
              {copy.checkout.someUnavailable}{" "}
              <Link href={`${base}/cart`} className="font-semibold underline">
                {copy.checkout.reviewCart}
              </Link>
              .
            </p>
          )}

          {state && !state.ok && (
            <p role="alert" className="mx-5 mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.message}</p>
          )}

          <div className="p-5 pt-4">
            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={pending || missingItems || !paymentMethod}
            >
              {pending ? copy.checkout.placingOrder : copy.checkout.placeOrderTotal.replace("{total}", formatAED(total))}
            </button>
            <Link
              href={`${base}/cart`}
              className="mt-2 block text-center text-xs font-medium text-muted transition hover:text-brand"
            >
              {copy.checkout.backToCart}
            </Link>
          </div>

          <div className="space-y-1.5 border-t border-line px-5 py-3 text-[11px] text-muted">
            <p className="flex items-center gap-1.5">
              <ShieldCheckIcon className="h-3.5 w-3.5 text-brand" />
              {copy.checkout.trustInspected}
            </p>
            <p className="flex items-center gap-1.5">
              <StoreIcon className="h-3.5 w-3.5 text-brand" />
              {copy.checkout.trustLocal}
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
