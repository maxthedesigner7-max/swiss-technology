import { categoryHref, categoryLabelIn } from "@/lib/category-list";
import Link from "next/link";
import {
  AwardIcon,
  BatteryIcon,
  categoryIcon,
  ChipIcon,
  HardDriveIcon,
  MemoryIcon,
  MonitorIcon,
  PaletteIcon,
  TagIcon,
  CheckIcon,
  ChevronRightIcon,
  MapPinIcon,
  MessageIcon,
  PackageIcon,
  PhoneIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  TruckIcon,
  UsersIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { AddToCartButton, BuyNowButton } from "@/components/add-to-cart";
import { InquiryForm } from "@/components/inquiry-form";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { ReserveForm } from "@/components/reserve-form";
import { StickyBuyBar } from "@/components/sticky-buy-bar";
import { Rail } from "@/components/store/rail";
import { BatteryMeter, ConditionNote } from "@/components/storefront-sections";
import { WishlistButton } from "@/components/wishlist-button";
import { dictionaries, type Copy, type Locale } from "@/i18n/copy";
import { getCategories } from "@/lib/categories";
import { formatAED, ltr } from "@/lib/format";
import { serializeJsonLd } from "@/lib/json-ld";
import { getRelatedProducts, type ProductView } from "@/lib/queries";
import { merchantReturnPolicy, returnsLine } from "@/lib/returns";
import { absoluteUrl } from "@/lib/seo";
import { getStoreSettings } from "@/lib/settings";
import { cityName, CONDITION_STYLES, productWhatsAppMessage, SITE, whatsappLink } from "@/lib/site";
import { storeStatus } from "@/lib/opening-hours";
import { deliveryFeeForStore } from "@/lib/store-config";

/** Product-page wording in each language (as the two pages used before they were merged). */
const LABELS = {
  en: {
    home: "Home",
    available: "In stock",
    sold: "Sold",
    viewed: "Viewed {n} times",
    reviews: "{n} reviews",
    reviewsOne: "1 review",
    save: "Save {n}%",
    saveAmount: "You save {amount}",
    chat: "Chat on WhatsApp",
    chatShort: "WhatsApp",
    reserveHint: "Reserve now and collect when we open.",
    outOfStock: "Out of stock",
    notifyMe: "Tell me when a similar device arrives",
    share: "Share this device on WhatsApp",
    was: "Was",
    bulk: "Buying 5 or more? Request a bulk quote",
    orCall: "or call {phone}",
    warranty: "Up to 6 months hardware & software warranty",
    pickup: "Free pickup at our store in {city}",
    deliveryFee: "Delivery within {days} days: {fee}, free on orders from {threshold}",
    deliveryFeeOnly: "Delivery within {days} days: {fee}",
    deliveryFree: "Free delivery within {days} days",
    highlights: "Highlights",
    details: "Details",
    description: "Description",
    features: "Features",
    specs: "Specifications",
    conditionReport: "Condition and battery",
    why: "Why buy from Swiss Technology",
    whyItems: [
      { title: "Inspected & graded", body: "Multi-point check before listing." },
      { title: "Honest condition", body: "The grade matches the device." },
      { title: "Real support", body: "Talk to a person on WhatsApp." },
    ],
    mightLike: "You might also like",
    spec: {
      brand: "Brand",
      category: "Category",
      processor: "Processor",
      ram: "RAM",
      storage: "Storage",
      graphics: "Graphics",
      screen: "Screen",
      color: "Colour",
      battery: "Battery health",
      condition: "Condition",
    },
  },
  ar: {
    home: "الرئيسية",
    available: "متوفر",
    sold: "مباع",
    viewed: "تمت مشاهدته {n} مرة",
    reviews: "{n} تقييم",
    reviewsOne: "تقييم واحد",
    save: "وفّر {n}%",
    saveAmount: "توفّر {amount}",
    chat: "تواصل عبر واتساب",
    chatShort: "واتساب",
    reserveHint: "احجزه الآن واستلمه عند فتح المتجر.",
    outOfStock: "غير متوفر",
    notifyMe: "نبّهني عند وصول جهاز مشابه",
    share: "شارك هذا الجهاز عبر واتساب",
    was: "كان",
    bulk: "تشتري 5 قطع أو أكثر؟ اطلب عرض سعر للجملة",
    orCall: "أو اتصل على {phone}",
    warranty: "ضمان حتى 6 أشهر على الأجهزة والبرمجيات",
    pickup: "استلام مجاني من متجرنا في {city}",
    deliveryFee: "توصيل خلال {days} أيام: {fee}، ومجاني للطلبات من {threshold}",
    deliveryFeeOnly: "توصيل خلال {days} أيام: {fee}",
    deliveryFree: "توصيل مجاني خلال {days} أيام",
    highlights: "أبرز المزايا",
    details: "التفاصيل",
    description: "الوصف",
    features: "المميزات",
    specs: "المواصفات",
    conditionReport: "الحالة والبطارية",
    why: "لماذا تشتري من Swiss Technology",
    whyItems: [
      { title: "مفحوص ومُقيَّم", body: "فحص متعدد النقاط قبل العرض." },
      { title: "حالة صادقة", body: "التقييم يطابق الجهاز." },
      { title: "دعم حقيقي", body: "تحدث مع شخص عبر واتساب." },
    ],
    mightLike: "قد يعجبك أيضًا",
    spec: {
      brand: "الماركة",
      category: "الفئة",
      processor: "المعالج",
      ram: "الذاكرة (RAM)",
      storage: "المساحة",
      graphics: "كرت الشاشة",
      screen: "الشاشة",
      color: "اللون",
      battery: "صحة البطارية",
      condition: "الحالة",
    },
  },
} as const;

const WHY_ICONS = [ShieldCheckIcon, PackageIcon, MessageIcon];

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/** A tap-to-open section for phones. Closed sections stay in the page, so search engines still read them. */
function Accordion({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-b border-rule [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-base font-bold text-ink">
        {title}
        <ChevronRightIcon className="h-4 w-4 shrink-0 rotate-90 text-faint transition-transform group-open:-rotate-90" />
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}

/**
 * The product page in the big-retailer layout: photos, the details column
 * (brand, name, rating, pay-later note, highlights, grade and battery), and a
 * bordered buy box with the price, services and actions. Underneath: full
 * details and specifications, questions, and similar devices.
 */
export async function ProductDetailView({ product, locale }: { product: ProductView; locale: Locale }) {
  const copy = dictionaries[locale];
  const l = LABELS[locale];
  const base = copy.base;
  const [related, settings, categories] = await Promise.all([
    getRelatedProducts(product.category, product.id, 10),
    getStoreSettings(),
    getCategories(),
  ]);

  const ar = locale === "ar";
  const category = categoryLabelIn(categories, product.category, locale);
  const condition = (copy.conditions as Record<string, string>)[product.condition] ?? product.condition;
  // Arabic copy when the catalogue has it, English otherwise.
  const description = (ar && product.descriptionAr) || product.description;
  const features = ar && product.featuresAr.length > 0 ? product.featuresAr : product.features;
  const color = (ar && product.colorAr) || product.color;
  const battery = (ar && product.batteryAr) || product.battery;
  const discount =
    product.oldPrice && product.oldPrice > product.price ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const conditionTag = CONDITION_STYLES[product.condition]?.replace(/ring-1 ring-\S+/g, "") ?? "bg-zinc-100 text-zinc-700";
  const whatsappHref = whatsappLink(productWhatsAppMessage(product.name, product.price));

  type SpecIcon = (props: { className?: string }) => React.ReactElement;
  const categoryInfo = categories.find((entry) => entry.key === product.category);
  const specs = (
    [
      [l.spec.brand, product.brand, TagIcon],
      [l.spec.category, category, categoryIcon(product.category, categoryInfo?.name ?? "", categoryInfo?.icon)],
      [l.spec.processor, product.processor, ChipIcon],
      [l.spec.ram, product.ram, MemoryIcon],
      [l.spec.storage, product.storage, HardDriveIcon],
      [l.spec.graphics, product.graphics, ChipIcon],
      [l.spec.screen, product.screen, MonitorIcon],
      [l.spec.color, color, PaletteIcon],
      [l.spec.battery, battery, BatteryIcon],
      [l.spec.condition, condition, AwardIcon],
    ] as [string, string | null, SpecIcon][]
  ).filter(([, value]) => Boolean(value)) as [string, string, SpecIcon][];
  // The headline specs shown as icon tiles beside the photos.
  const keySpecs = specs.filter(([label]) =>
    ([l.spec.processor, l.spec.ram, l.spec.storage, l.spec.screen, l.spec.battery, l.spec.color] as string[]).includes(label),
  ).slice(0, 4);

  // Delivery as checkout charges it for this device on its own: the fee, or
  // free once the price reaches the free-delivery amount (Admin → Settings).
  const productDeliveryFee = deliveryFeeForStore(product.price, "delivery", settings);
  const deliveryLine =
    productDeliveryFee === 0
      ? fill(l.deliveryFree, { days: SITE.deliveryDays })
      : settings.freeDeliveryOver > 0
        ? fill(l.deliveryFee, {
            days: SITE.deliveryDays,
            fee: formatAED(productDeliveryFee),
            threshold: formatAED(settings.freeDeliveryOver),
          })
        : fill(l.deliveryFeeOnly, { days: SITE.deliveryDays, fee: formatAED(productDeliveryFee) });

  // What Google reads for price, stock and delivery results. Photos and
  // addresses must be absolute. The delivery fee is the one checkout charges.
  // The return window is the one in Admin → Settings (7 days unless changed), the same number the Terms, the FAQ and My account use.
  const productUrl = absoluteUrl(`${base}/products/${product.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.slug,
    url: productUrl,
    brand: { "@type": "Brand", name: product.brand },
    description,
    image: product.images.map(absoluteUrl),
    itemCondition: "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "AED",
      price: product.price,
      itemCondition: "https://schema.org/UsedCondition",
      availability:
        product.status === "sold"
          ? "https://schema.org/SoldOut"
          : product.stock > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: settings.storeName, url: absoluteUrl(`${base}/`) },
      ...(settings.returnWindowDays > 0
        ? { hasMerchantReturnPolicy: merchantReturnPolicy(settings.returnWindowDays, absoluteUrl(`${base}/terms#returns`)) }
        : {}),
      ...(settings.deliveryEnabled
        ? {
            shippingDetails: {
              "@type": "OfferShippingDetails",
              shippingRate: {
                "@type": "MonetaryAmount",
                value: productDeliveryFee,
                currency: "AED",
              },
              shippingDestination: { "@type": "DefinedRegion", addressCountry: "AE" },
              deliveryTime: {
                "@type": "ShippingDeliveryTime",
                handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
                transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: SITE.deliveryDays - 1, unitCode: "DAY" },
              },
            },
          }
        : {}),
    },
  };

  // Shoppers pass links around on WhatsApp: a one-tap share with the name, price and address.
  const shareHref = `https://wa.me/?text=${encodeURIComponent(`${product.name} (${formatAED(product.price)}) | ${settings.storeName}\n${productUrl}`)}`;

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: l.home, item: absoluteUrl(`${base}/`) },
      { "@type": "ListItem", position: 2, name: category, item: absoluteUrl(categoryHref(base, product.category)) },
      { "@type": "ListItem", position: 3, name: product.name, item: productUrl },
    ],
  };

  // Whether the shop is open right now, so the pickup line says when a device can be collected.
  const status = storeStatus();
  const statusText = status.open
    ? fill(copy.home.openUntil, { time: status.until })
    : fill(status.tomorrow ? copy.home.opensTomorrow : copy.home.opensToday, { time: status.opens });

  const service = "flex items-center gap-3 text-[13px] text-ink-soft lg:text-sm";
  const tile = "icon-tile h-7 w-7 lg:h-9 lg:w-9";
  const tileIcon = "h-4 w-4 lg:h-[18px] lg:w-[18px]";

  // The grade and stock chips, shown with the price (under the name on phones, in the buy box on desktop).
  const statusChips = (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`rounded-sm px-1.5 py-0.5 text-[11px] font-extrabold uppercase rtl:tracking-normal ${conditionTag}`}>{condition}</span>
      <span
        className={`rounded-sm px-1.5 py-0.5 text-[11px] font-bold ${
          product.stock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-600"
        }`}
      >
        {product.stock > 0 ? l.available : l.sold}
      </span>
    </div>
  );

  const featuresList = (
    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
      {features.map((feature) => (
        <li key={feature} className="flex items-start gap-2 text-sm text-ink-soft">
          <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-deal" />
          {feature}
        </li>
      ))}
    </ul>
  );

  const specsTable = (
    <dl className="mt-5 overflow-hidden rounded-lg border border-rule">
      {specs.map(([label, value, Icon]) => (
        <div key={label} className="grid grid-cols-[150px_1fr] items-center gap-3 px-4 py-2.5 text-sm odd:bg-surface lg:grid-cols-[160px_1fr]">
          <dt className="flex items-center gap-2.5 text-muted">
            <Icon className="h-4 w-4 shrink-0 text-brand" />
            {label}
          </dt>
          <dd className="font-semibold text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbLd) }} />

      <div className="container-page pt-4">
        <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted" aria-label="Breadcrumb">
          <Link prefetch={false} href={`${base}/`} className="py-1 hover:text-brand">
            {l.home}
          </Link>
          <span aria-hidden="true">/</span>
          <Link prefetch={false} href={categoryHref(base, product.category)} className="py-1 hover:text-brand">
            {category}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-brand" dir="auto">
            {product.name}
          </span>
        </nav>
      </div>

      {/* Phones: photos, name and price, then the buy buttons, then the details in tap-to-open sections.
          Desktop: photos | details | buy box, side by side. */}
      <div className="container-page grid gap-y-6 py-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_330px] lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:gap-y-0">
        {/* On desktop the photos stay in view while the page scrolls. */}
        <div className="lg:sticky lg:top-[86px] lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
          <ProductGallery images={product.images} name={product.name} badge={condition} />
        </div>

        <div className="min-w-0 lg:col-start-2 lg:row-start-1">
          <Link prefetch={false}
            href={`${base}/shop?brand=${encodeURIComponent(product.brand)}`}
            className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink underline underline-offset-4 hover:text-brand rtl:tracking-normal"
          >
            {product.brand}
          </Link>
          <h1 className="mt-2 text-2xl font-normal leading-snug text-ink sm:text-[26px]" dir="auto">
            {product.name}
          </h1>

          {/* No star rating until there are verified buyer reviews (the
              catalogue's came over from the old website). */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
            <span>{category}</span>
            <span className="ms-auto text-faint">{fill(l.viewed, { n: product.views })}</span>
          </div>

          {/* Phones and tablets: grade, stock and price right under the name; the buy buttons come next. */}
          <div className="mt-4 lg:hidden">
            {statusChips}
            {discount > 0 && <p className="deal-text mt-3">{fill(l.save, { n: discount })}</p>}
            <p className={`flex flex-wrap items-baseline gap-x-2 ${discount > 0 ? "mt-1" : "mt-3"}`}>
              <span className="text-[28px] font-extrabold leading-none text-ink">{formatAED(product.price)}</span>
              {discount > 0 && product.oldPrice && (
                <span className="text-sm text-muted">
                  {l.was} <span className="text-faint line-through">{formatAED(product.oldPrice)}</span>
                </span>
              )}
            </p>
            {discount > 0 && product.oldPrice && (
              <p className="mt-1.5 text-xs font-semibold text-deal">{fill(l.saveAmount, { amount: formatAED(product.oldPrice - product.price) })}</p>
            )}
            {keySpecs.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {keySpecs.map(([label, value, Icon]) => (
                  <li key={label} className="flex items-center gap-1.5 rounded-full border border-rule px-3 py-1.5 text-xs font-semibold text-ink">
                    <Icon className="h-3.5 w-3.5 text-brand" />
                    <span className="sr-only">{label}: </span>
                    <span dir="auto">{value}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Desktop only: the headline specs, highlights, grade and battery sit under the name. On phones they live in the
            tap-to-open sections further down, so each fact appears once. */}
        <div className="hidden min-w-0 lg:col-start-2 lg:row-start-2 lg:block">
          {keySpecs.length > 0 && (
            <ul
              className={`mt-5 grid gap-2 ${
                keySpecs.length === 4
                  ? "grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4"
                  : keySpecs.length === 3
                    ? "grid-cols-3"
                    : "grid-cols-2"
              }`}
            >
              {keySpecs.map(([label, value, Icon]) => (
                <li key={label} className="group flex flex-col items-center gap-1.5 rounded-lg border border-rule px-2 py-3 text-center transition-colors duration-300 hover:border-ink">
                  <span className="icon-tile icon-tile-fill h-9 w-9">
                    <Icon className="icon-nudge h-[18px] w-[18px]" />
                  </span>
                  <span className="text-xs text-muted">{label}</span>
                  <span className="line-clamp-2 text-xs font-bold leading-snug text-ink" dir="auto">
                    {value}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {features.length > 0 && (
            <ul className="mt-5 list-disc space-y-1.5 ps-5 text-sm text-ink-soft marker:text-faint">
              {features.slice(0, 6).map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <ConditionNote locale={locale} condition={product.condition} />
            <BatteryMeter locale={locale} battery={battery} />
          </div>
        </div>

        <aside className="lg:sticky lg:top-[86px] lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:self-start">
          {/* On phones the price is already under the name, so the buy box opens with the buttons. */}
          <div className="flex flex-col rounded-lg border border-rule bg-white lg:block">
            <div className="hidden border-b border-rule p-5 lg:block">
              {statusChips}
              {discount > 0 && <p className="deal-text mt-4">{fill(l.save, { n: discount })}</p>}
              <p className={`flex flex-wrap items-baseline gap-x-2 ${discount > 0 ? "mt-1" : "mt-4"}`}>
                <span className="text-[28px] font-extrabold leading-none text-ink">{formatAED(product.price)}</span>
                {discount > 0 && product.oldPrice && (
                  <span className="text-sm text-muted">
                    {l.was} <span className="text-faint line-through">{formatAED(product.oldPrice)}</span>
                  </span>
                )}
              </p>
              {discount > 0 && product.oldPrice && (
                <p className="mt-1.5 text-xs font-semibold text-deal">{fill(l.saveAmount, { amount: formatAED(product.oldPrice - product.price) })}</p>
              )}
            </div>

            <ul className="order-2 space-y-2 border-t border-rule p-4 lg:order-none lg:space-y-3 lg:border-b lg:border-t-0 lg:p-5">
              <li className={service}>
                <span className={tile}><ShieldCheckIcon className={tileIcon} /></span>
                {l.warranty}
              </li>
              <li className={service}>
                <span className={tile}><MapPinIcon className={tileIcon} /></span>
                <span className="min-w-0">
                  <span className="block">{fill(l.pickup, { city: ar ? cityName(SITE.city, "ar") : SITE.city })}</span>
                  <span className={`mt-0.5 block text-xs font-semibold ${status.open ? "text-emerald-700" : "text-amber-800"}`}>
                    {statusText}
                    {!status.open && product.stock > 0 ? ` · ${l.reserveHint}` : ""}
                  </span>
                </span>
              </li>
              {settings.deliveryEnabled && (
                <li className={service}>
                  <span className={tile}><TruckIcon className={tileIcon} /></span>
                  {deliveryLine}
                </li>
              )}
              {settings.returnWindowDays > 0 && (
                <li className={service}>
                  <span className={tile}><RotateCcwIcon className={tileIcon} /></span>
                  <Link prefetch={false} href={`${base}/terms#returns`} className="underline-offset-2 hover:text-brand hover:underline">
                    {returnsLine(settings.returnWindowDays, locale)}
                  </Link>
                </li>
              )}
            </ul>

            {/* One strong button; Buy now is quieter; WhatsApp and Reserve share a row. */}
            <div id="product-actions" className="order-1 grid grid-cols-2 gap-2.5 p-4 lg:order-none lg:p-5">
              <AddToCartButton slug={product.slug} stock={product.stock} variant="detail" className="btn-cta col-span-2 w-full" />
              <BuyNowButton slug={product.slug} stock={product.stock} className="btn-cta btn-cta-quiet col-span-2 w-full" />
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`btn btn-whatsapp w-full px-3 text-center leading-tight ${product.stock > 0 ? "" : "col-span-2"}`}
              >
                <WhatsAppIcon className="h-[18px] w-[18px] shrink-0" />
                {product.stock > 0 ? l.chatShort : l.chat}
              </a>
              {product.stock > 0 ? (
                <ReserveForm slug={product.slug} productName={product.name} />
              ) : (
                <a href="#inquiry" className="btn btn-primary col-span-2">
                  {l.notifyMe}
                </a>
              )}
            </div>

            <div className="order-3 space-y-3 border-t border-rule p-4 lg:order-none lg:p-5">
              <WishlistButton slug={product.slug} name={product.name} variant="full" className="w-full" />
              <Link prefetch={false}
                href={`${base}/bulk-orders?product=${encodeURIComponent(product.name)}`}
                className="flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
              >
                <UsersIcon className="h-4 w-4" />
                {l.bulk}
              </Link>
              <a href={shareHref} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline">
                <WhatsAppIcon className="h-4 w-4" />
                {l.share}
              </a>
              <a href={`tel:${SITE.phoneHref}`} className="flex items-center gap-1.5 text-xs text-muted hover:text-brand">
                <PhoneIcon className="h-3.5 w-3.5" />
                {fill(l.orCall, { phone: ltr(SITE.phone) })}
              </a>
            </div>
          </div>
        </aside>
      </div>

      {/* Phones: the details in tap-to-open sections, so the page stays short. */}
      <section className="container-page pb-8 lg:hidden" aria-label={l.details}>
        <div className="border-t border-rule">
          {(description || features.length > 0) && (
            <Accordion title={l.description} open>
              {description && <p className="text-[15px] leading-relaxed text-ink-soft">{description}</p>}
              {features.length > 0 && <div className={description ? "mt-4" : ""}>{featuresList}</div>}
            </Accordion>
          )}
          {specs.length > 0 && <Accordion title={l.specs}>{specsTable}</Accordion>}
          <Accordion title={l.conditionReport}>
            <div className="grid gap-3">
              <ConditionNote locale={locale} condition={product.condition} />
              <BatteryMeter locale={locale} battery={battery} />
            </div>
          </Accordion>
        </div>
      </section>

      {/* Desktop: details and specifications side by side. */}
      {(description || features.length > 0 || specs.length > 0) && (
        <section data-reveal className="mt-4 hidden border-t-8 border-surface lg:block">
          <div className="container-page grid gap-10 py-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div>
              <h2 className="store-title">{l.details}</h2>
              {description && <p className="mt-5 text-[15px] leading-relaxed text-ink-soft">{description}</p>}
              {features.length > 0 && (
                <>
                  <h3 className="mt-8 text-base font-bold text-ink">{l.features}</h3>
                  {featuresList}
                </>
              )}
            </div>
            {specs.length > 0 && (
              <div>
                <h2 className="store-title">{l.specs}</h2>
                {specsTable}
              </div>
            )}
          </div>
        </section>
      )}

      <div className="container-page grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        <div className="hidden rounded-lg border border-rule p-6 lg:block">
          <h2 className="text-lg font-bold text-ink">{l.why}</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            {l.whyItems.map((item, index) => {
              const Icon = WHY_ICONS[index] ?? ShieldCheckIcon;
              return (
                <div key={item.title} className="group">
                  <span className="icon-tile icon-tile-fill h-11 w-11">
                    <Icon className="icon-nudge h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-bold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
        <InquiryForm productId={product.id} productName={product.name} variant={product.stock > 0 ? "ask" : "notify"} />
      </div>

      {related.length > 0 && (
        <section data-reveal className="container-page pt-12">
          <div className="flex items-end justify-between gap-4">
            <h2 className="store-title">{l.mightLike}</h2>
            <Link prefetch={false} href={categoryHref(base, product.category)} className="text-sm font-semibold text-brand hover:underline">
              {copy.store.viewAll}
            </Link>
          </div>
          <Rail label={l.mightLike} className="mt-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={{ ...item, description: "", descriptionAr: null, features: [], featuresAr: [] }} copy={copy as unknown as Copy} />
            ))}
          </Rail>
        </section>
      )}

      <StickyBuyBar
        targetId="product-actions"
        slug={product.slug}
        stock={product.stock}
        name={product.name}
        price={formatAED(product.price)}
        whatsappHref={whatsappHref}
      />
    </>
  );
}
