"use client";

import Image from "@/components/image";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState, useTransition } from "react";
import {
  ArrowRightIcon,
  CartIcon,
  CheckIcon,
  ChevronRightIcon,
  CreditCardIcon,
  MapPinIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  StoreIcon,
  TruckIcon,
  UserIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { accountCopy, fillCopy } from "@/i18n/account-copy";
import {
  placeOrder,
  type CheckoutState,
  type CheckoutValues,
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
import { StickySubmit } from "@/components/sticky-submit";
import { FIELD_LIMITS } from "@/lib/form-limits";
import { useProductsBySlugs } from "@/lib/use-products-by-slugs";
import { getEmiratesList, getPopularAreas } from "@/lib/uae-locations";

/** Cart → Details & payment → Confirmation, as the big stores show at checkout. */
function CheckoutSteps({ current }: { current: 1 | 2 }) {
  const t = useCopy().store;
  const steps = [t.stepCart, t.stepDetails, t.stepDone];
  return (
    <ol aria-label={t.checkoutProgress} className="mx-auto mb-8 flex max-w-xl items-center">
      {steps.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={label} className={`flex items-center ${index < steps.length - 1 ? "flex-1" : ""}`} aria-current={active ? "step" : undefined}>
            <span className="flex flex-col items-center gap-1.5">
              <span
                className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold transition-colors duration-500 ${
                  done ? "bg-deal text-white" : active ? "bg-brand text-white ring-4 ring-brand/15" : "bg-surface text-faint ring-1 ring-line"
                }`}
              >
                {done ? <CheckIcon className="h-4 w-4" /> : index + 1}
              </span>
              <span className={`whitespace-nowrap text-[11px] font-semibold sm:text-xs ${active ? "text-ink" : "text-muted"}`}>{label}</span>
            </span>
            {index < steps.length - 1 && (
              <span className="mx-2 mb-5 h-0.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
                <span className={`block h-full bg-deal transition-transform duration-700 ease-[var(--ease-out)] ${done && index + 1 <= current ? "scale-x-100" : "scale-x-0"} origin-left rtl:origin-right`} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** A section title with its step number. */
function StepHeading({ n, children }: { n: number; children: string }) {
  // The copy numbers its titles ("1 · Contact details"); the badge shows the number instead.
  const title = children.replace(/^\s*[\d\u0660-\u0669]+\s*[·.]\s*/, "");
  return (
    <h2 className="flex items-center gap-2.5 text-base font-bold text-ink">
      <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-[11px] font-bold text-white">{n}</span>
      {title}
    </h2>
  );
}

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
      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition duration-200 ${
        checked ? "border-brand bg-brand/5 ring-1 ring-brand/20" : "border-rule bg-white hover:border-ink"
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="mt-1 h-4 w-4 shrink-0 accent-[#e10c0c]"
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

export type CheckoutAddress = { id: string; label: string; address: string; emirate: string; isDefault: boolean };

export type CheckoutAccount = {
  name: string;
  phone: string;
  email: string;
  emirate: string;
  address: string;
  /** Saved addresses, default first. */
  addresses?: CheckoutAddress[];
};

const NEW_ADDRESS = "new";

export function CheckoutForm({ settings, account = null }: { settings: StoreSettings; account?: CheckoutAccount | null }) {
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
  // After a failed attempt, what the shopper typed; before that, their saved profile.
  const values: Partial<CheckoutValues> | undefined = state && !state.ok ? state.values : (account ?? undefined);
  const a = accountCopy(copy.locale);
  // Signed in with saved addresses: pick one (the default to start with) or type a new one.
  const savedAddresses = account?.addresses ?? [];
  const [addressChoice, setAddressChoice] = useState<string>(() => savedAddresses[0]?.id ?? NEW_ADDRESS);
  const chosenAddress = savedAddresses.find((entry) => entry.id === addressChoice) ?? null;
  const [selectedEmirate, setSelectedEmirate] = useState<string>(
    () => values?.emirate || (copy.locale.startsWith("ar") ? "دبي" : "Dubai")
  );
  const [addressText, setAddressText] = useState<string>(
    () => (savedAddresses.length > 0 && !(state && !state.ok) ? "" : (values?.address ?? ""))
  );
  const popularAreas = getPopularAreas(selectedEmirate, copy.locale);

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
      <div className="container-page py-10">
        <CheckoutSteps current={2} />
        <div className="anim-fade-up mx-auto max-w-2xl">
          <div className="text-center">
            <span className="relative mx-auto grid h-16 w-16 place-items-center">
              <span className="absolute inset-0 rounded-full bg-emerald-400/30 motion-safe:animate-ping [animation-duration:1.8s] [animation-iteration-count:2]" aria-hidden="true" />
              <span className="anim-bump relative grid h-16 w-16 place-items-center rounded-full bg-deal text-white shadow-[0_12px_28px_-10px_rgba(15,122,61,0.7)]">
                <CheckIcon className="h-8 w-8" />
              </span>
            </span>
            <h1 className="mt-5 text-3xl font-normal text-ink sm:text-4xl">{copy.checkout.orderPlaced}</h1>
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
                  <dt>{copy.checkout.discount} ({success.discountCode})</dt>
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
                {copy.receipt.payment}: {copy.receipt.paymentMethods[success.paymentMethod as keyof typeof copy.receipt.paymentMethods] ?? paymentLabel(success.paymentMethod)}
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
            <div className="flex shrink-0 flex-col gap-2 sm:items-end">
              <Link href={success.receiptPath} className="btn-cta">
                <ReceiptIcon className="h-4 w-4" />
                {copy.checkout.viewReceipt}
              </Link>
              {account && (
                <Link href={`${base}/account/orders`} className="text-xs font-semibold text-brand hover:underline">
                  {a.myAccount} · {a.orders}
                </Link>
              )}
            </div>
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
      <div className="container-page py-10" aria-busy="true">
        <div className="mx-auto mb-8 flex max-w-xl justify-between">
          {[0, 1, 2].map((step) => (
            <span key={step} className="skeleton h-8 w-8 rounded-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-4">
            <span className="skeleton block h-48 rounded-lg" />
            <span className="skeleton block h-40 rounded-lg" />
            <span className="skeleton block h-32 rounded-lg" />
          </div>
          <span className="skeleton block h-80 rounded-lg" />
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="container-page py-16">
        <div className="anim-fade-up grid place-items-center rounded-lg border border-dashed border-rule bg-surface/60 px-6 py-20 text-center">
          <span className="animate-float grid h-14 w-14 place-items-center rounded-full bg-white text-brand shadow-lg shadow-ink/10 ring-1 ring-line">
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

  const submitLabel = pending ? (
    <>
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
      {copy.checkout.placingOrder}
    </>
  ) : (
    <>
      <ShieldCheckIcon className="h-4 w-4" />
      {copy.checkout.placeOrderTotal.replace("{total}", formatAED(total))}
    </>
  );

  return (
    <div className="container-page py-8">
      <CheckoutSteps current={1} />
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

        {/* Phones: the total and the devices in one tap-to-open line at the top; the full summary is further down. */}
        <details className="card group overflow-hidden lg:hidden [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5">
            <span className="min-w-0 text-sm font-bold text-ink">
              {copy.checkout.orderSummary} <span className="font-normal text-muted">({rows.reduce((sum, row) => sum + row.qty, 0)})</span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="text-base font-extrabold text-ink">{formatAED(total)}</span>
              <ChevronRightIcon className="h-4 w-4 rotate-90 text-faint transition-transform group-open:-rotate-90" />
            </span>
          </summary>
          <ul className="divide-y divide-line border-t border-line px-5">
            {rows.map((row) => (
              <li key={row.slug} className="flex items-center gap-3 py-2.5 text-xs">
                <span className="min-w-0 flex-1 truncate font-semibold text-ink">{row.product.name}</span>
                <span className="shrink-0 text-faint">{copy.checkout.qty.replace("{n}", String(row.qty))}</span>
                <span className="shrink-0 font-semibold text-ink">{formatAED(row.product.price * row.qty)}</span>
              </li>
            ))}
          </ul>
        </details>

        <div className="space-y-4">
          <section className="card anim-fade-up p-5 sm:p-6">
            <StepHeading n={1}>{copy.checkout.contactDetails}</StepHeading>
            {account && (
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                <UserIcon className="h-3.5 w-3.5 text-brand" />
                {fillCopy(a.hello, { name: account.name.split(" ")[0] })} ·
                <Link href={`${base}/account/profile`} className="font-semibold text-brand hover:underline">
                  {a.edit}
                </Link>
              </p>
            )}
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

          <section className="card anim-fade-up p-5 sm:p-6">
            <StepHeading n={2}>{settings.deliveryEnabled ? copy.checkout.deliveryOrPickup : copy.checkout.pickupOnly}</StepHeading>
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
              <div key="delivery" className="anim-fade-up mt-4 grid gap-4 sm:grid-cols-2">
                {savedAddresses.length > 0 && (
                  <fieldset className="sm:col-span-2">
                    <legend className="mb-2 flex w-full items-center justify-between gap-3">
                      <span className="label mb-0">{a.savedAddresses}</span>
                      <Link href={`${base}/account/addresses`} className="text-xs font-semibold text-brand hover:underline">
                        {a.manageAddresses}
                      </Link>
                    </legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {[...savedAddresses, null].map((entry) => {
                        const id = entry?.id ?? NEW_ADDRESS;
                        const checked = addressChoice === id;
                        return (
                          <label
                            key={id}
                            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition ${
                              checked ? "border-brand bg-brand/5 ring-1 ring-brand/20" : "border-rule bg-white hover:border-ink"
                            }`}
                          >
                            <input
                              type="radio"
                              name="addressChoice"
                              value={id}
                              checked={checked}
                              onChange={() => setAddressChoice(id)}
                              className="mt-0.5 h-4 w-4 shrink-0 accent-[#e10c0c]"
                            />
                            {entry ? (
                              <span className="min-w-0">
                                <span className="flex items-center gap-2 font-semibold text-ink">
                                  {entry.label || a.addressDefaultLabel}
                                  {entry.isDefault && (
                                    <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-muted ring-1 ring-line">
                                      {a.defaultBadge}
                                    </span>
                                  )}
                                </span>
                                <span className="mt-0.5 block text-xs leading-relaxed text-muted [overflow-wrap:anywhere]">
                                  {entry.address}
                                  {entry.emirate ? `, ${entry.emirate}` : ""}
                                </span>
                              </span>
                            ) : (
                              <span className="font-semibold text-ink">{a.newAddress}</span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                )}
                {chosenAddress ? (
                  <>
                    <input type="hidden" name="address" value={chosenAddress.address} />
                    <input type="hidden" name="emirate" value={chosenAddress.emirate} />
                  </>
                ) : (
                  <>
                    <div>
                      <label className="label" htmlFor="checkout-emirate">
                        {copy.checkout.cityEmirate}
                      </label>
                      <select
                        id="checkout-emirate"
                        name="emirate"
                        className="field"
                        value={selectedEmirate}
                        onChange={(e) => setSelectedEmirate(e.target.value)}
                        required
                      >
                        <option value="">{copy.checkout.emiratePlaceholder || "Select Emirate"}</option>
                        {getEmiratesList(copy.locale).map((em) => (
                          <option key={em.value} value={em.value}>
                            {em.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <div className="flex items-center justify-between">
                        <label className="label" htmlFor="checkout-address">
                          {copy.checkout.streetAddress}
                        </label>
                        {popularAreas.length > 0 && (
                          <span className="text-[11px] text-muted">
                            {copy.locale.startsWith("ar") ? "اختر منطقة للسرعة أو اكتب بالتفصيل" : "Quick area or enter details"}
                          </span>
                        )}
                      </div>
                      <input
                        id="checkout-address"
                        maxLength={FIELD_LIMITS.address}
                        name="address"
                        className="field"
                        autoComplete="street-address"
                        placeholder={
                          copy.locale.startsWith("ar")
                            ? "المنطقة، الشارع، المبنى / الفيلا، رقم الشقة"
                            : "Area, Street, Building / Villa, Apartment / Suite"
                        }
                        value={addressText}
                        onChange={(e) => setAddressText(e.target.value)}
                        required
                      />
                      {popularAreas.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="text-xs text-muted me-1">
                            {copy.locale.startsWith("ar") ? "مناطق شائعة:" : "Popular areas:"}
                          </span>
                          {popularAreas.slice(0, 8).map((area) => (
                            <button
                              key={area}
                              type="button"
                              onClick={() => {
                                setAddressText((prev) => {
                                  const trimmed = prev.trim();
                                  if (!trimmed) return area + ", ";
                                  if (trimmed.includes(area)) return trimmed;
                                  return `${area}, ${trimmed}`;
                                });
                              }}
                              className="inline-flex items-center rounded-full border border-rule bg-surface/80 px-2.5 py-0.5 text-[11px] font-medium text-ink transition hover:border-brand hover:text-brand"
                            >
                              + {area}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
                <div className={chosenAddress ? "sm:col-span-2" : undefined}>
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
                {account && !chosenAddress && (
                  <label className="flex items-center gap-2.5 text-sm text-ink-soft sm:col-span-2">
                    <input type="checkbox" name="saveAddress" defaultChecked className="h-4 w-4 accent-[#e10c0c]" />
                    {a.saveToAddressBook}
                  </label>
                )}
              </div>
            ) : (
              <div key="pickup" className="anim-fade-up mt-4 space-y-4">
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

          <section className="card anim-fade-up p-5 sm:p-6">
            <StepHeading n={3}>{copy.checkout.paymentMethod}</StepHeading>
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
          <div className="border-b border-rule bg-surface px-5 py-3.5">
            <h2 className="text-base font-bold text-ink">{copy.checkout.orderSummary}</h2>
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
              <dd key={total} className="anim-fade text-lg font-extrabold text-ink">{formatAED(total)}</dd>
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
              id="place-order"
              type="submit"
              className="btn-cta w-full"
              disabled={pending || missingItems || !paymentMethod}
            >
              {submitLabel}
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

        {/* Phones: the same button pinned to the screen while the real one is out of sight. */}
        <StickySubmit targetId="place-order" disabled={pending || missingItems || !paymentMethod}>
          {submitLabel}
        </StickySubmit>
      </form>
    </div>
  );
}
