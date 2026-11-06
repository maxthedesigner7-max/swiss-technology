import Image from "@/components/image";
import Link from "next/link";
import {
  BatteryIcon,
  CartIcon,
  ChevronRightIcon,
  ClockIcon,
  MapPinIcon,
  PhoneIcon,
  SearchIcon,
  ShieldCheckIcon,
  StoreIcon,
  TruckIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { ProductCard } from "@/components/product-card";
import { dictionaries, type Copy, type Locale } from "@/i18n/copy";
import { formatAED } from "@/lib/format";
import type { ProductView } from "@/lib/queries";
import { CONDITION_STYLES, SITE, whatsappLink } from "@/lib/site";
import { batteryPercent, type BandSummary, type BrandCount, type GradeSummary } from "@/lib/storefront";

/*
 * Home and product-page sections shared by the English and Arabic storefronts.
 * Server components: they ship no JavaScript, and the motion comes from the
 * CSS in globals.css (animate-rise, data-reveal), which honours reduced motion.
 */

/** The copy for a language, typed like useCopy() so both dictionaries read the same. */
function copyFor(locale: Locale): Copy {
  return dictionaries[locale] as unknown as Copy;
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/** How far up the condition scale each grade sits (4 = best), for the little meters. */
const GRADE_LEVEL: Record<string, number> = { "Like New": 4, Excellent: 3, Good: 2, Fair: 1 };
const GRADE_FILL: Record<string, string> = {
  "Like New": "bg-emerald-500",
  Excellent: "bg-sky-500",
  Good: "bg-amber-500",
  Fair: "bg-orange-500",
};

function GradeScale({ condition }: { condition: string }) {
  const level = GRADE_LEVEL[condition] ?? 0;
  return (
    <div className="flex gap-1" aria-hidden="true">
      {[0, 1, 2, 3].map((step) => (
        <span
          key={step}
          className={`h-1.5 flex-1 rounded-full ${step < level ? (GRADE_FILL[condition] ?? "bg-ink") : "bg-line"}`}
        />
      ))}
    </div>
  );
}

function SectionHeader({
  title,
  subtitle,
  href,
  linkLabel,
}: {
  title: string;
  subtitle: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h2>
        <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className="group hidden shrink-0 items-center gap-1 text-sm font-semibold text-brand hover:underline sm:flex"
        >
          {linkLabel}
          <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

/** Three live figures under the hero copy: units in stock, brands, lowest price. */
export function HeroStats({
  locale,
  inStock,
  brands,
  fromPrice,
}: {
  locale: Locale;
  inStock: number;
  brands: number;
  fromPrice: number | null;
}) {
  const copy = copyFor(locale).home;
  const stats = [
    { label: copy.statsInStock, value: inStock.toLocaleString("en-AE") },
    { label: copy.statsBrands, value: brands.toLocaleString("en-AE") },
    ...(fromPrice !== null ? [{ label: copy.statsFrom, value: fromPrice.toLocaleString("en-AE"), unit: "AED" }] : []),
  ];

  return (
    <dl className="animate-rise mt-10 grid grid-cols-3 gap-2 [--delay:320ms] sm:gap-3">
      {stats.map((stat) => (
        // flex-col-reverse: the figure reads first while dt/dd keep their semantic order.
        <div
          key={stat.label}
          className="flex flex-col-reverse rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3 sm:px-4"
        >
          <dt className="mt-0.5 text-[11px] leading-tight text-white/55 sm:text-xs">{stat.label}</dt>
          <dd className="whitespace-nowrap text-lg font-bold text-white sm:text-2xl" dir="ltr">
            {"unit" in stat && <span className="me-1 text-[0.6em] font-semibold text-white/60">{stat.unit}</span>}
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Phones don't show the large featured card, so they get this compact version instead. */
export function HeroMobileProduct({ locale, product }: { locale: Locale; product: ProductView }) {
  const copy = copyFor(locale);
  return (
    <Link
      href={`${copy.base}/products/${product.slug}`}
      className="animate-rise mt-8 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] p-2.5 transition [--delay:400ms] active:scale-[0.99] lg:hidden"
    >
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-black/30">
        {product.images[0] && (
          <Image src={product.images[0]} alt={product.name} fill sizes="64px" className="object-cover" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">{copy.home.featuredDevice}</p>
        <p className="mt-0.5 truncate text-sm font-semibold text-white" dir="auto">
          {product.name}
        </p>
      </div>
      <p className="shrink-0 text-sm font-bold text-white">{formatAED(product.price)}</p>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Home sections                                                       */
/* ------------------------------------------------------------------ */

/** `className` sets the vertical spacing: bottom-only after a white section, both sides after a grey one. */
export function BrandStrip({
  locale,
  brands,
  className = "pb-14 sm:pb-16",
}: {
  locale: Locale;
  brands: BrandCount[];
  className?: string;
}) {
  if (brands.length === 0) return null;
  const copy = copyFor(locale);

  return (
    <section className={`container-page ${className}`} data-reveal>
      <SectionHeader title={copy.home.brandsTitle} subtitle={copy.home.brandsSubtitle} />
      <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {brands.map((brand) => (
          <Link
            key={brand.name}
            href={`${copy.base}/shop?q=${encodeURIComponent(brand.name)}`}
            className="group flex shrink-0 items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-sm"
          >
            {brand.name}
            <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-muted transition group-hover:bg-brand/8 group-hover:text-brand">
              {fill(copy.home.brandCount, { n: brand.count })}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function DealsSection({ locale, products }: { locale: Locale; products: ProductView[] }) {
  if (products.length === 0) return null;
  const copy = copyFor(locale);

  return (
    <section className="container-page py-14 sm:py-16">
      <SectionHeader
        title={copy.home.dealsTitle}
        subtitle={copy.home.dealsSubtitle}
        href={`${copy.base}/shop`}
        linkLabel={copy.home.viewAll}
      />
      <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}

export function BudgetSection({ locale, bands }: { locale: Locale; bands: BandSummary[] }) {
  const copy = copyFor(locale);

  return (
    <section className="bg-surface py-14 sm:py-16">
      <div className="container-page">
        <SectionHeader title={copy.home.budgetTitle} subtitle={copy.home.budgetSubtitle} />
        <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {bands.map((band) => {
            const body = (
              <>
                {/* Decorative glow that grows on hover. */}
                <span className="pointer-events-none absolute -end-8 -top-8 h-24 w-24 rounded-full bg-brand/[0.06] transition-transform duration-500 group-hover:scale-150" />
                <span className="relative text-[11px] font-bold uppercase tracking-[0.14em] text-faint">
                  {fill(copy.home.budgetDevices, { n: band.count })}
                </span>
                <span className="relative mt-2 block text-base font-bold text-ink sm:text-xl">
                  {copy.shop.priceBands[band.key]}
                </span>
                <span className="relative mt-1 block text-xs text-muted">
                  {band.from !== null ? fill(copy.home.budgetFrom, { price: formatAED(band.from) }) : copy.home.budgetEmpty}
                </span>
                {band.count > 0 && (
                  <span className="relative mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                    {copy.home.viewAll}
                    <ChevronRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
                  </span>
                )}
              </>
            );
            const className =
              "group relative block overflow-hidden rounded-2xl border border-line bg-white p-4 sm:p-5";
            return band.count > 0 ? (
              <Link
                key={band.key}
                href={`${copy.base}/shop?price=${band.key}`}
                data-reveal
                className={`${className} transition duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_18px_40px_-26px_rgba(0,0,0,0.45)]`}
              >
                {body}
              </Link>
            ) : (
              <div key={band.key} data-reveal className={`${className} opacity-60`}>
                {body}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function GradesSection({ locale, grades }: { locale: Locale; grades: GradeSummary[] }) {
  const copy = copyFor(locale);

  return (
    <section className="container-page py-14 sm:py-16">
      <SectionHeader title={copy.home.gradesTitle} subtitle={copy.home.gradesSubtitle} />
      <div className="mt-7 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {grades.map((grade) => {
          const label = copy.conditions[grade.condition] ?? grade.condition;
          return (
            <Link
              key={grade.condition}
              href={`${copy.base}/shop?condition=${encodeURIComponent(grade.condition)}`}
              data-reveal
              className="group flex flex-col rounded-2xl border border-line bg-white p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-26px_rgba(0,0,0,0.45)]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className={`badge ${CONDITION_STYLES[grade.condition] ?? ""}`}>{label}</span>
                <span className="text-xs text-faint">{fill(copy.home.gradeCount, { n: grade.count })}</span>
              </div>
              <div className="mt-4">
                <GradeScale condition={grade.condition} />
              </div>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-soft">{copy.grades[grade.condition]}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                {fill(copy.home.gradeBrowse, { grade: label })}
                <ChevronRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>
      <p className="mt-5 flex items-center gap-2 text-sm text-muted">
        <ShieldCheckIcon className="h-4 w-4 shrink-0 text-brand" />
        {copy.home.gradesNote}
      </p>
    </section>
  );
}

const STEP_ICONS = [SearchIcon, CartIcon, TruckIcon, ShieldCheckIcon];

export function StepsSection({ locale, deliveryEnabled }: { locale: Locale; deliveryEnabled: boolean }) {
  const copy = copyFor(locale);
  // Step 3 is "pick up or delivery"; with delivery off it becomes pickup only.
  const steps = deliveryEnabled ? copy.home.steps : copy.home.steps.map((step, index) => (index === 2 ? copy.home.pickupStep : step));

  return (
    <section className="bg-surface py-14 sm:py-16">
      <div className="container-page">
        <SectionHeader title={copy.home.stepsTitle} subtitle={copy.home.stepsSubtitle} />
        <ol className="relative mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Connecting rule behind the step icons on wide screens. */}
          <span className="pointer-events-none absolute inset-x-[12.5%] top-[2.6rem] hidden h-px bg-gradient-to-r from-transparent via-brand/30 to-transparent lg:block" />
          {steps.map((step, index) => {
            const Icon = index === 2 && !deliveryEnabled ? StoreIcon : (STEP_ICONS[index] ?? ShieldCheckIcon);
            return (
              <li key={step.title} data-reveal className="relative rounded-2xl border border-line bg-white p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand text-white shadow-[0_10px_24px_-10px_rgba(241,14,14,0.7)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-bold tracking-wider text-faint">0{index + 1}</span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-ink">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.body}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export function VisitSection({ locale }: { locale: Locale }) {
  const copy = copyFor(locale);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    // The street is a Google Plus Code; "<code> <city>" is the form Maps resolves to the exact spot.
    `${SITE.street} ${SITE.city}`,
  )}`;

  return (
    <section className="container-page pb-14 sm:pb-16">
      <div
        data-reveal
        className="grid gap-6 overflow-hidden rounded-3xl border border-line bg-surface p-6 sm:p-8 lg:grid-cols-[1.15fr_1fr] lg:items-center"
      >
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand ring-1 ring-line">
            <StoreIcon className="h-3.5 w-3.5" />
            {SITE.city}
          </p>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{copy.home.visitTitle}</h2>
          <p className="mt-1.5 text-sm text-muted">{copy.home.visitSubtitle}</p>
          <p className="mt-5 flex items-start gap-2.5 text-sm text-ink-soft">
            <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <span dir="ltr">
              {SITE.street}, {SITE.city}
            </span>
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-dark">
              <MapPinIcon className="h-4 w-4" />
              {copy.home.directions}
            </a>
            <a href={`tel:${SITE.phoneHref}`} className="btn btn-outline">
              <PhoneIcon className="h-4 w-4" />
              {copy.home.call}
              <span dir="ltr">{SITE.phone}</span>
            </a>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-white p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <ClockIcon className="h-4 w-4 text-brand" />
            {copy.home.openingHours}
          </p>
          <dl className="mt-3 divide-y divide-line text-sm">
            {SITE.hours.map((slot, index) => (
              <div key={slot.days} className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-muted">{copy.home.hoursDays[index] ?? slot.days}</dt>
                <dd className="font-semibold text-ink" dir="ltr">
                  {slot.time}
                </dd>
              </div>
            ))}
          </dl>
          <a
            href={whatsappLink("Hi Swiss Technology, I'd like to visit the store.")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp mt-4 w-full"
          >
            <WhatsAppIcon className="h-[18px] w-[18px]" />
            {copy.product.chatOnWhatsapp}
          </a>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Product page                                                        */
/* ------------------------------------------------------------------ */

/** What this listing's grade means, with the four-step scale and a link to the FAQ. */
export function ConditionNote({ locale, condition }: { locale: Locale; condition: string }) {
  const copy = copyFor(locale);
  const meaning = copy.grades[condition as keyof typeof copy.grades];
  if (!meaning) return null;

  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink">{copy.product.gradeTitle}</p>
        <span className={`badge ${CONDITION_STYLES[condition] ?? ""}`}>
          {copy.conditions[condition as keyof typeof copy.conditions] ?? condition}
        </span>
      </div>
      <div className="mt-3">
        <GradeScale condition={condition} />
      </div>
      <p className="mt-2.5 text-sm text-ink-soft">{meaning}</p>
      <Link href={`${copy.base}/faq`} className="mt-2 inline-block text-xs font-semibold text-brand hover:underline">
        {copy.product.gradeLink}
      </Link>
    </div>
  );
}

/** A battery-health bar for listings that state a percentage. */
export function BatteryMeter({ locale, battery }: { locale: Locale; battery: string | null }) {
  const percent = batteryPercent(battery);
  if (percent === null) return null;
  const copy = copyFor(locale).product;
  const tone = percent >= 90 ? "bg-emerald-500" : percent >= 80 ? "bg-amber-500" : "bg-orange-500";

  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 font-semibold text-ink">
          <BatteryIcon className="h-4 w-4 text-brand" />
          {copy.batteryHealth}
        </span>
        <span className="font-bold text-ink" dir="ltr">
          {percent}%
        </span>
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-surface"
        role="meter"
        aria-label={copy.batteryHealth}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={`animate-grow h-full rounded-full ${tone}`} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2.5 text-xs text-muted">{copy.batteryAsk}</p>
    </div>
  );
}
