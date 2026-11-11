import type { Metadata } from "next";
import Image from "@/components/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  CheckIcon,
  MapPinIcon,
  MessageIcon,
  ShieldCheckIcon,
  StarIcon,
  TagIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { GlowBackdrop, IconTile, stagger } from "@/components/premium";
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
import { ar } from "@/i18n/copy";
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
  alternates: alternatesFor("/", "ar"),
};

const FEATURES = [
  {
    icon: ShieldCheckIcon,
    title: "مفحوص ومُقيَّم",
    body: "يخضع كل جهاز لفحص شامل قبل عرضه، مع تقييم صادق لحالته.",
  },
  {
    icon: TagIcon,
    title: "أسعار عادلة وشفافة",
    body: "بدون مساومات. السعر المعروض يعكس الحالة الفعلية للجهاز.",
  },
  {
    icon: MessageIcon,
    title: "تحدث مع شخص حقيقي",
    body: "راسلنا عبر واتساب لأي سؤال قبل إتمام عملية الشراء.",
  },
];

/** Tiles per row on wide screens: one row for up to six categories. */
function tileColumns(count: number): string {
  if (count <= 3) return "lg:grid-cols-3";
  if (count === 4) return "lg:grid-cols-4";
  if (count === 5) return "lg:grid-cols-5";
  return "lg:grid-cols-6";
}

export default async function ArabicHomePage() {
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
      return { key: c.key, label: categoryLabelIn(categories, c.key, "ar"), count: items.length, image };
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
                الشارقة · الإمارات
              </p>

              <h1 className="animate-rise mt-5 max-w-2xl text-4xl font-bold leading-[1.06] tracking-tight [--delay:80ms] sm:text-5xl lg:text-[3.9rem]">
                تقنية مستعملة بجودة عالية،{" "}
                <span className="bg-gradient-to-l from-[#ff5a4e] to-orange-400 bg-clip-text text-transparent">
                  بتقييم صادق.
                </span>
              </h1>

              <p className="animate-rise mt-6 max-w-xl text-base leading-relaxed text-white/70 [--delay:160ms] sm:text-lg">
                آيفون، آيباد، أجهزة لابتوب والمزيد — مفحوصة ومُقيّمة وبأسعار عادلة. تصفح الكتالوج
                وراسلنا مباشرة عبر واتساب للشراء.
              </p>

              <div className="animate-rise mt-8 flex flex-wrap items-center gap-3 [--delay:240ms]">
                <Link href="/ar/shop" className="group btn bg-white text-ink hover:bg-white/90">
                  تصفح جميع الأجهزة
                  <ArrowRightIcon className="h-4 w-4 -scale-x-100 transition-transform group-hover:-translate-x-0.5" />
                </Link>
                <a
                  href={whatsappLink("مرحبًا، أحتاج مساعدة في اختيار جهاز.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp"
                >
                  <WhatsAppIcon className="h-[18px] w-[18px]" />
                  تواصل عبر واتساب
                </a>
              </div>

              <HeroStats
                locale="ar"
                inStock={highlights.inStock}
                brands={highlights.brands.length}
                fromPrice={highlights.fromPrice}
              />
              {heroProduct && <HeroMobileProduct locale="ar" product={heroProduct} />}
            </div>

            {heroProduct && (
              <div className="animate-rise relative hidden [--delay:200ms] lg:block">
                <div className="absolute -inset-6 rounded-[2rem] bg-white/5 blur-2xl" />
                <Link
                  href={`/ar/products/${heroProduct.slug}`}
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
                    <span className="badge absolute start-3 top-3 bg-white text-ink">
                      {ar.conditions[heroProduct.condition as keyof typeof ar.conditions] ?? heroProduct.condition}
                    </span>
                  </div>
                  <div className="flex items-end justify-between gap-4 px-3 py-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/50">
                        جهاز مميّز
                      </p>
                      <p className="mt-1 text-base font-semibold text-white">{heroProduct.name}</p>
                    </div>
                    <p className="shrink-0 text-lg font-bold text-white">{formatAED(heroProduct.price)}</p>
                  </div>
                </Link>
              </div>
            )}
          </div>

          {marquee.length > 0 && (
            <div className="relative border-t border-white/10 py-3" dir="ltr">
              <div className="flex w-max animate-marquee items-center gap-3">
                {[...marquee, ...marquee].map((p, i) => (
                  <span key={`${p.id}-${i}`} className="flex items-center gap-2 text-xs text-white/60">
                    {p.name}
                    <span className="text-white/40">·</span>
                    <span className="font-semibold text-white/80">{formatAED(p.price)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ============ FEATURES ============ */}
      <section className="border-b border-line bg-white">
        <div className="container-page grid gap-4 py-12 sm:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <div
              key={feature.title}
              data-reveal
              style={stagger(index)}
              className="group rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgba(17,18,20,0.04)] transition duration-300 hover:-translate-y-1 hover:border-brand/20 hover:shadow-[0_22px_48px_-28px_rgba(0,0,0,0.4)]"
            >
              <IconTile icon={feature.icon} />
              <h3 className="mt-4 text-base font-semibold text-ink">{feature.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{feature.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============ CATEGORIES ============ */}
      {categoryTiles.length > 0 && (
      <section className="bg-surface py-14">
        <div className="container-page">
          <SectionHeader
            eyebrow={ar.home.eyebrows.categories}
            title="تسوق حسب الفئة"
            subtitle="اعثر على ما تحتاجه بالضبط، مُقيّمًا وجاهزًا."
            href="/ar/shop"
            linkLabel="عرض الكل"
          />
          <div className={`mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 ${tileColumns(categoryTiles.length)}`}>
            {categoryTiles.map((tile, index) => (
              <Link
                key={tile.key}
                href={`/ar/shop?category=${tile.key}`}
                data-reveal
                style={stagger(index % 3)}
                className="group relative overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(17,18,20,0.04)] transition duration-300 hover:-translate-y-1 hover:border-brand/20 hover:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.5)]"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-surface">
                  {tile.image && (
                    <Image
                      src={tile.image}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 50vw, 20vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                </div>
                <div className="p-3">
                  <p className="text-sm font-semibold text-ink">
                    {tile.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">{tile.count} جهاز</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      )}

      <BrandStrip locale="ar" brands={highlights.brands} className="py-14 sm:py-16" />

      {/* ============ LATEST ============ */}
      <section className="container-page py-14">
        <SectionHeader
          eyebrow={ar.home.eyebrows.latest}
          title="أحدث المنتجات"
          subtitle="مخزون جديد، مفحوص ومصوّر قبل عرضه."
          href="/ar/shop"
          linkLabel="عرض الكل"
        />
        <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {latest.map((product, index) => (
            <ProductCard key={product.id} product={product} priority={index < 3} />
          ))}
        </div>
      </section>

      <BudgetSection locale="ar" bands={highlights.bands} />
      <DealsSection locale="ar" products={highlights.deals} />
      <StepsSection locale="ar" deliveryEnabled={settings.deliveryEnabled} />
      <GradesSection locale="ar" grades={highlights.grades} />

      {/* ============ TESTIMONIALS ============ */}
      <section className="bg-surface py-14">
        <div className="container-page">
          <SectionHeader eyebrow={ar.home.eyebrows.reviews} title="آراء عملائنا" subtitle="مشترون حقيقيون، استلام حقيقي، بدون مفاجآت." />
          <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                quote:
                  "اشترى iPhone يشبه الجديد تمامًا بنصف السعر. كانوا صريحين بشأن صحة البطارية قبل أن أسأل.",
                name: "Fatima R.",
                detail: "اشترى iPhone 14 Pro",
              },
              {
                quote: "تواصل سهل عبر واتساب واستلمت اللابتوب في نفس اليوم. كما وُصف تمامًا.",
                name: "James T.",
                detail: "اشترى MacBook Pro",
              },
              {
                quote: "اللمسة التيتانيوم بدت كأنها جديدة وصحة البطارية مطابقة تمامًا لما هو مذكور.",
                name: "Omar H.",
                detail: "اشترى iPhone 15 Pro Max",
              },
            ].map((item, index) => (
              <figure
                key={item.name}
                data-reveal
                style={stagger(index)}
                className="card p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-28px_rgba(0,0,0,0.4)]"
              >
                <div className="flex gap-0.5 text-brand">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <StarIcon key={i} className="h-3.5 w-3.5" />
                  ))}
                </div>
                <blockquote className="mt-3 text-sm leading-relaxed text-ink-soft">“{item.quote}”</blockquote>
                <figcaption className="mt-4 flex items-center gap-2.5 border-t border-line pt-4">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-brand/10 text-xs font-bold text-brand">
                    {item.name.charAt(0)}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-ink">{item.name}</span>
                    <span className="block text-[11px] text-faint">{item.detail}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ============ LOOKING FOR A DEVICE ============ */}
      <section className="container-page py-14">
        <div data-reveal className="relative overflow-hidden rounded-3xl bg-ink text-white">
          <GlowBackdrop dark />
          <div className="shine" aria-hidden="true" />
          <div className="relative flex flex-col gap-6 p-8 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-wa">
                <MessageIcon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">تبحث عن جهاز معين؟</h2>
              <p className="mt-2 text-lg text-white/80">أخبرنا بالموديل والميزانية عبر واتساب.</p>
              <p className="mt-3 text-sm leading-relaxed text-white/55">وسنعلمك فور توفره.</p>
            </div>
            <a
              href={whatsappLink("مرحبًا، أبحث عن جهاز معين.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp shrink-0"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              تواصل عبر واتساب
            </a>
          </div>
        </div>
      </section>

      <VisitSection locale="ar" />

      {/* ============ TRUST ============ */}
      <section className="border-t border-line bg-surface py-12">
        <div className="container-page grid gap-6 sm:grid-cols-3">
          {[
            { icon: ShieldCheckIcon, title: "معتمد", body: "كل جهاز يمر بفحص متعدد النقاط." },
            { icon: CheckIcon, title: "تقييم صادق", body: "الوصف يطابق حالة الجهاز الفعلية." },
            { icon: MessageIcon, title: "دعم حقيقي", body: "تحدث مع شخص حقيقي عبر واتساب." },
          ].map((item, index) => (
            <div key={item.title} data-reveal style={stagger(index)} className="group flex items-start gap-3">
              <IconTile icon={item.icon} size="sm" />
              <div>
                <p className="text-sm font-semibold text-ink">{item.title}</p>
                <p className="mt-0.5 text-xs text-muted">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
