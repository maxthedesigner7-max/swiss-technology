import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CheckIcon,
  MapPinIcon,
  PackageIcon,
  PhoneIcon,
  ShieldCheckIcon,
  StarIcon,
  TruckIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { InquiryForm } from "@/components/inquiry-form";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { ReserveForm } from "@/components/reserve-form";
import { StickyBuyBar } from "@/components/sticky-buy-bar";
import { BatteryMeter, ConditionNote } from "@/components/storefront-sections";
import { WishlistButton } from "@/components/wishlist-button";
import { AddToCartButton, BuyNowButton } from "@/components/add-to-cart";
import { prisma } from "@/lib/db";
import { formatAED } from "@/lib/format";
import { serializeJsonLd } from "@/lib/json-ld";
import { getProductBySlug, getRelatedProducts } from "@/lib/queries";
import { CONDITION_STYLES, productWhatsAppMessage, SITE, whatsappLink } from "@/lib/site";
import { getStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

const CATEGORY_LABELS: Record<string, string> = {
  iphone: "آيفون",
  "android-phones": "هواتف أندرويد",
  ipad: "آيباد",
  laptops: "أجهزة لابتوب",
  smartwatches: "ساعات ذكية",
  accessories: "إكسسوارات",
};

const CONDITION_LABELS: Record<string, string> = {
  "Like New": "كالجديد",
  Excellent: "ممتاز",
  Good: "جيد",
  Fair: "مقبول",
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "الجهاز غير موجود" };
  return {
    title: `${product.name} — ${CONDITION_LABELS[product.condition] ?? product.condition}`,
    description: product.description || `${product.name} متوفر في ${SITE.name}.`,
  };
}

export default async function ArabicProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  await prisma.product.update({ where: { slug }, data: { views: { increment: 1 } } }).catch(() => {});

  const [related, settings] = await Promise.all([
    getRelatedProducts(product.category, product.id, 4),
    getStoreSettings(),
  ]);
  const category = CATEGORY_LABELS[product.category] ?? product.category;
  const condition = CONDITION_LABELS[product.condition] ?? product.condition;
  // Arabic copy when the catalogue has it, English otherwise.
  const description = product.descriptionAr || product.description;
  const features = product.featuresAr.length > 0 ? product.featuresAr : product.features;
  const color = product.colorAr || product.color;
  const battery = product.batteryAr || product.battery;

  const specs = [
    ["الماركة", product.brand],
    ["الفئة", category],
    ["المساحة", product.storage],
    ["اللون", color],
    ["صحة البطارية", battery],
    ["الحالة", condition],
  ].filter(([, value]) => Boolean(value)) as [string, string][];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    brand: { "@type": "Brand", name: product.brand },
    description: product.description,
    image: product.images,
    itemCondition: "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      priceCurrency: "AED",
      price: product.price,
      availability:
        product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <div className="border-b border-line bg-surface">
        <div className="container-page py-3 text-xs text-muted">
          <nav className="flex flex-wrap items-center gap-1.5" aria-label="Breadcrumb">
            <Link href="/ar/shop" className="transition hover:text-brand">
              تصفح جميع الأجهزة
            </Link>
            <span>/</span>
            <Link href={`/ar/shop?category=${product.category}`} className="transition hover:text-brand">
              {category}
            </Link>
            <span>/</span>
            <span className="text-ink">{product.name}</span>
          </nav>
        </div>
      </div>

      <div className="container-page grid gap-10 py-8 lg:grid-cols-2 lg:gap-14 lg:py-12">
        {/* On desktop the photos stay in view while the details column scrolls. */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <ProductGallery images={product.images} name={product.name} badge={condition} />
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-faint">
            {product.brand} · {category}
          </p>
          <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={`badge ${CONDITION_STYLES[product.condition] ?? "bg-zinc-100 text-zinc-600"}`}>
              {condition}
            </span>
            <span
              className={`badge ${
                product.stock > 0
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200"
              }`}
            >
              {product.stock > 0 ? "متوفر" : "مباع"}
            </span>
            {product.rating != null && product.reviewCount > 0 && (
              <span className="flex items-center gap-1 text-xs text-muted">
                <StarIcon className="h-3.5 w-3.5 text-brand" />
                <span className="font-semibold text-ink">{product.rating.toFixed(1)}</span>(
                {product.reviewCount})
              </span>
            )}
            <span className="text-xs text-faint">تمت مشاهدته {product.views} مرة</span>
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-ink sm:text-4xl">{formatAED(product.price)}</span>
            {product.oldPrice && product.oldPrice > product.price && (
              <span className="text-lg text-faint line-through">{formatAED(product.oldPrice)}</span>
            )}
          </div>
          <p className="mt-2 text-xs text-muted">
            أو {formatAED(Math.round(product.price / 4))} × 4 — بدون فوائد مع Tabby أو Tamara
          </p>

          <div id="product-actions" className="mt-6 grid gap-2.5 sm:grid-cols-2">
            <AddToCartButton slug={product.slug} stock={product.stock} variant="detail" className="w-full" />
            <BuyNowButton slug={product.slug} stock={product.stock} className="w-full" />
            <a
              href={whatsappLink(productWhatsAppMessage(product.name, product.price))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              تواصل عبر واتساب
            </a>
            {product.stock > 0 ? (
              <ReserveForm slug={product.slug} productName={product.name} />
            ) : (
              <span className="btn btn-outline cursor-not-allowed opacity-60">غير متوفر</span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <WishlistButton slug={product.slug} name={product.name} variant="full" className="flex-1" />
            <a
              href={`tel:${SITE.phoneHref}`}
              className="flex items-center gap-1.5 text-xs text-muted transition hover:text-brand"
            >
              <PhoneIcon className="h-3.5 w-3.5" />
              أو اتصل على {SITE.phone}
            </a>
          </div>

          <ul className="mt-6 space-y-3 border-t border-line pt-6 text-sm text-ink-soft">
            <li className="flex items-start gap-2.5">
              <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              ضمان 7 أيام على كل جهاز معتمد
            </li>
            <li className="flex items-start gap-2.5">
              <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              استلام مجاني من متجرنا في {SITE.city}
            </li>
            {settings.deliveryEnabled && (
              <li className="flex items-start gap-2.5">
                <TruckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                التوصيل متاح — راسلنا للتفاصيل والرسوم
              </li>
            )}
          </ul>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <ConditionNote locale="ar" condition={product.condition} />
            <BatteryMeter locale="ar" battery={product.batteryAr || product.battery} />
          </div>

          {description && (
            <section className="mt-7 border-t border-line pt-6">
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">الوصف</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{description}</p>
            </section>
          )}

          {features.length > 0 && (
            <section className="mt-7 border-t border-line pt-6">
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">المميزات</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-ink-soft">
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    {feature}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {specs.length > 0 && (
            <section className="mt-7 border-t border-line pt-6">
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">المواصفات</h2>
              <dl className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line">
                {specs.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[130px_1fr] gap-3 bg-white px-4 py-2.5 text-sm">
                    <dt className="text-muted">{label}</dt>
                    <dd className="font-medium text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>

      <div className="container-page grid gap-6 pb-12 lg:grid-cols-[1.2fr_1fr]">
        <div className="card p-6">
          <h2 className="text-base font-semibold text-ink">لماذا تشتري من Swiss Technology</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              {
                icon: ShieldCheckIcon,
                title: "مفحوص ومُقيَّم",
                body: "فحص متعدد النقاط قبل العرض.",
              },
              { icon: PackageIcon, title: "حالة صادقة", body: "التقييم يطابق الجهاز." },
              { icon: StarIcon, title: "دعم حقيقي", body: "تحدث مع شخص عبر واتساب." },
            ].map((item) => (
              <div key={item.title}>
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand/8 text-brand">
                  <item.icon className="h-4 w-4" />
                </span>
                <p className="mt-2.5 text-sm font-semibold text-ink">{item.title}</p>
                <p className="mt-0.5 text-xs text-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </div>

        <InquiryForm productId={product.id} productName={product.name} />
      </div>

      {related.length > 0 && (
        <section className="bg-surface py-14">
          <div className="container-page">
            <h2 className="text-2xl font-bold tracking-tight text-ink">قد يعجبك أيضًا</h2>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}

      <StickyBuyBar
        targetId="product-actions"
        slug={product.slug}
        stock={product.stock}
        name={product.name}
        price={formatAED(product.price)}
        whatsappHref={whatsappLink(productWhatsAppMessage(product.name, product.price))}
      />
    </>
  );
}
