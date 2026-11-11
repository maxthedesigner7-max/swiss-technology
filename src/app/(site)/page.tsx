import type { Metadata } from "next";
import Image from "@/components/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  MapPinIcon,
  MessageIcon,
  ShieldCheckIcon,
  SparkleIcon,
  StarIcon,
  TagIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { ProductCard } from "@/components/product-card";
import {
  BrandStrip,
  BudgetSection,
  DealsSection,
  GradesSection,
  HeroMobileProduct,
  HeroStats,
  SectionHeader,
  StepsSection,
  VisitSection,
} from "@/components/storefront-sections";
import { GlowBackdrop, IconTile, stagger } from "@/components/premium";
import { formatAED } from "@/lib/format";
import { getAllActiveProducts } from "@/lib/queries";
import { getCategories } from "@/lib/categories";
import { categoryLabelIn } from "@/lib/category-list";
import { whatsappLink } from "@/lib/site";
import { homeHighlights } from "@/lib/storefront";
import { getStoreSettings } from "@/lib/settings";
import { alternatesFor } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: alternatesFor("/", "en"),
};

const TESTIMONIALS = [
  {
    quote:
      "Bought an iPhone that looked brand new for half the price. They were upfront about the battery health before I even asked.",
    name: "Fatima R.",
    detail: "Bought iPhone 14 Pro",
  },
  {
    quote:
      "Easy WhatsApp back-and-forth, picked up the laptop same day. Exactly as described, no surprises.",
    name: "James T.",
    detail: "Bought MacBook Pro",
  },
  {
    quote:
      "Titanium finish looked untouched and the battery health was exactly as listed. Would buy from them again.",
    name: "Omar H.",
    detail: "Bought iPhone 15 Pro Max",
  },
];

const FEATURES = [
  {
    icon: ShieldCheckIcon,
    title: "Inspected & Graded",
    body: "Every device passes a multi-point check before it's listed, with an honest condition grade.",
  },
  {
    icon: TagIcon,
    title: "Fair, Transparent Pricing",
    body: "No haggling games. The price you see reflects the real condition of the device.",
  },
  {
    icon: MessageIcon,
    title: "Talk to a Real Person",
    body: "Message us on WhatsApp with any question before you commit to buying.",
  },
];

/** Tiles per row on wide screens: one row for up to six categories. */
function tileColumns(count: number): string {
  if (count <= 3) return "lg:grid-cols-3";
  if (count === 4) return "lg:grid-cols-4";
  if (count === 5) return "lg:grid-cols-5";
  return "lg:grid-cols-6";
}

export default async function HomePage() {
  const [products, settings, categories] = await Promise.all([getAllActiveProducts(), getStoreSettings(), getCategories()]);
  const featured = products.filter((p) => p.featured).slice(0, 3);
  const latest = (featured.length ? featured : products.slice(0, 3)).slice(0, 3);
  const heroProduct = featured[0] ?? products[0];
  const marquee = products.slice(0, 10);
  const highlights = homeHighlights(products);

  const categoryTiles = categories
    .filter((c) => c.visible && c.showOnHome)
    .map((c) => {
      const items = products.filter((p) => p.category === c.key);
      // The category's own photo, else the newest listing that has one, so one image-less product doesn't blank the tile.
      const image = c.image || items.find((p) => p.images.length > 0)?.images[0];
      return { key: c.key, label: categoryLabelIn(categories, c.key, "en"), count: items.length, image };
    });

  return (
    <>
      {/* ============ HERO ============ */}
      <section className="hero-glow relative overflow-hidden text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(241,14,14,0.25),transparent_55%)]" />
        <GlowBackdrop dark />
        <div className="container-page relative">
          <div className="grid grid-cols-1 gap-12 py-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-20">
            <div>
              <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-white/75">
                <MapPinIcon className="h-3.5 w-3.5" />
                Sharjah · UAE
              </p>

              <h1 className="animate-rise mt-5 max-w-2xl text-4xl font-bold leading-[1.06] tracking-tight [--delay:80ms] sm:text-5xl lg:text-[3.9rem]">
                Quality pre-owned tech,{" "}
                <span className="bg-gradient-to-r from-[#ff5a4e] to-orange-400 bg-clip-text text-transparent">
                  honestly graded.
                </span>
              </h1>

              <p className="animate-rise mt-6 max-w-xl text-base leading-relaxed text-white/70 [--delay:160ms] sm:text-lg">
                iPhones, iPads, laptops and more — inspected, graded and priced fairly. Browse the
                catalog and message us directly on WhatsApp to buy.
              </p>

              <div className="animate-rise mt-8 flex flex-wrap items-center gap-3 [--delay:240ms]">
                <Link href="/shop" className="group btn bg-white text-ink hover:bg-white/90">
                  Shop All Devices
                  <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <a
                  href={whatsappLink("Hi Swiss Technology, I'd like help choosing a device.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp"
                >
                  <WhatsAppIcon className="h-[18px] w-[18px]" />
                  Chat on WhatsApp
                </a>
              </div>

              <HeroStats
                locale="en"
                inStock={highlights.inStock}
                brands={highlights.brands.length}
                fromPrice={highlights.fromPrice}
              />
              {heroProduct && <HeroMobileProduct locale="en" product={heroProduct} />}
            </div>

            {heroProduct && (
              <div className="animate-rise relative hidden [--delay:200ms] lg:block">
                <div className="absolute -inset-6 rounded-[2rem] bg-white/5 blur-2xl" />
                <Link
                  href={`/products/${heroProduct.slug}`}
                  className="animate-float relative block overflow-hidden rounded-3xl border border-white/15 bg-white/[0.06] p-3 shadow-2xl backdrop-blur-sm"
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-black/30">
                    {heroProduct.images[0] && (
                      <Image
                        src={heroProduct.images[0]}
                        alt={heroProduct.name}
                        fill
                        priority
                        sizes="(max-width: 1024px) 0px, 480px"
                        className="object-cover"
                      />
                    )}
                    <span className="badge absolute left-3 top-3 bg-white text-ink">{heroProduct.condition}</span>
                  </div>
                  <div className="flex items-end justify-between gap-4 px-3 py-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/50">
                        Featured device
                      </p>
                      <p className="mt-1 text-base font-semibold text-white">{heroProduct.name}</p>
                    </div>
                    <p className="shrink-0 text-lg font-bold text-white">{formatAED(heroProduct.price)}</p>
                  </div>
                </Link>
              </div>
            )}
          </div>

          {/* marquee */}
          {marquee.length > 0 && (
            <div className="relative border-t border-white/10 py-3">
              <div className="flex w-max animate-marquee items-center gap-3">
                {[...marquee, ...marquee].map((p, i) => (
                  <Link
                    key={`${p.id}-${i}`}
                    href={`/products/${p.slug}`}
                    className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white/70 transition hover:border-white/25 hover:text-white"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                    {p.name}
                    <span className="font-semibold text-white">{formatAED(p.price)}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ============ FEATURES ============ */}
      <section className="border-b border-line bg-white">
        <div className="container-page grid gap-4 py-12 sm:grid-cols-3">
          {FEATURES.map((f, index) => (
            <div
              key={f.title}
              data-reveal
              style={stagger(index)}
              className="group rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgba(17,18,20,0.04)] transition duration-300 hover:-translate-y-1 hover:border-brand/20 hover:shadow-[0_22px_48px_-28px_rgba(0,0,0,0.4)]"
            >
              <IconTile icon={f.icon} />
              <h2 className="mt-4 text-base font-semibold text-ink">{f.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============ CATEGORIES ============ */}
      {categoryTiles.length > 0 && (
      <section className="container-page py-14 sm:py-16">
        <SectionHeader
          eyebrow="Browse"
          title="Shop by Category"
          subtitle="Find exactly what you need, graded and ready to go."
          href="/shop"
          linkLabel="View all"
        />

        <div className={`mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 ${tileColumns(categoryTiles.length)}`}>
          {categoryTiles.map((c, index) => (
            <Link
              key={c.key}
              href={`/shop?category=${c.key}`}
              data-reveal
              style={stagger(index % 3)}
              className="group relative overflow-hidden rounded-2xl border border-line bg-surface transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.5)]"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-surface">
                {c.image ? (
                  <Image
                    src={c.image}
                    alt={c.label}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="grid h-full place-items-center text-faint">
                    <SparkleIcon />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3">
                  <p className="text-sm font-semibold text-white">{c.label}</p>
                  <p className="text-[11px] text-white/70">{c.count} available</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
      )}

      <BrandStrip locale="en" brands={highlights.brands} />

      {/* ============ LATEST LISTINGS ============ */}
      <section className="bg-surface py-14 sm:py-16">
        <div className="container-page">
          <SectionHeader
            eyebrow="Just in"
            title="Latest Listings"
            subtitle="Fresh stock, checked and photographed before it goes live."
            href="/shop"
            linkLabel="View all"
          />

          <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {latest.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i === 0} />
            ))}
          </div>

          <div className="mt-6 sm:hidden">
            <Link href="/shop" className="btn btn-outline w-full">
              View all devices <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <DealsSection locale="en" products={highlights.deals} />
      <BudgetSection locale="en" bands={highlights.bands} />
      <GradesSection locale="en" grades={highlights.grades} />
      <StepsSection locale="en" deliveryEnabled={settings.deliveryEnabled} />

      {/* ============ TESTIMONIALS ============ */}
      <section className="container-page py-14 sm:py-16">
        <SectionHeader eyebrow="Reviews" title="What Customers Say" subtitle="Real buyers, real pickups, no surprises." />

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.map((t, index) => (
            <figure
              key={t.name}
              data-reveal
              style={stagger(index)}
              className="flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(17,18,20,0.04)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-28px_rgba(0,0,0,0.4)]"
            >
              <div className="flex gap-0.5 text-brand">
                {Array.from({ length: 5 }).map((_, i) => (
                  <StarIcon key={i} className="h-3.5 w-3.5" />
                ))}
              </div>
              <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-ink-soft">“{t.quote}”</blockquote>
              <figcaption className="mt-4 flex items-center gap-2.5 border-t border-line pt-4">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-brand/10 text-xs font-bold text-brand">
                  {t.name.charAt(0)}
                </span>
                <span>
                  <span className="block text-sm font-semibold text-ink">{t.name}</span>
                  <span className="block text-[11px] text-faint">{t.detail}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <VisitSection locale="en" />

      {/* ============ CTA ============ */}
      <section className="container-page pb-4">
        <div data-reveal className="relative overflow-hidden rounded-3xl bg-ink text-white">
          <GlowBackdrop dark />
          <div className="shine" aria-hidden="true" />
          <div className="relative flex flex-col gap-6 p-8 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Looking for something specific?</h2>
              <p className="mt-2 text-lg text-white/80">Tell us what you need.</p>
              <p className="mt-3 text-sm leading-relaxed text-white/55">
                Send us the model and budget on WhatsApp — we&apos;ll let you know as soon as it&apos;s in stock.
              </p>
              <p className="mt-4 flex items-center gap-2 text-sm text-white/60">
                <MessageIcon className="h-4 w-4 text-wa" />
                Typical reply time: under 15 minutes during store hours.
              </p>
            </div>
            <a
              href={whatsappLink("Hi Swiss Technology, I'm looking for a specific device. Can you help?")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp shrink-0"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
