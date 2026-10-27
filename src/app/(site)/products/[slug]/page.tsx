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
import { categoryLabel, CONDITION_STYLES, productWhatsAppMessage, SITE, whatsappLink } from "@/lib/site";
import { getStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Device not found" };
  return {
    title: `${product.name} — ${product.condition}`,
    description: product.description || `${product.name} available at ${SITE.name}.`,
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  // Fire-and-forget view counter.
  await prisma.product.update({ where: { slug }, data: { views: { increment: 1 } } }).catch(() => {});

  const [related, settings] = await Promise.all([
    getRelatedProducts(product.category, product.id, 4),
    getStoreSettings(),
  ]);
  const specs = [
    ["Brand", product.brand],
    ["Category", categoryLabel(product.category)],
    ["Storage", product.storage],
    ["Colour", product.color],
    ["Battery health", product.battery],
    ["Condition", product.condition],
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
            <Link href="/shop" className="transition hover:text-brand">
              Shop All Devices
            </Link>
            <span>/</span>
            <Link href={`/shop?category=${product.category}`} className="transition hover:text-brand">
              {categoryLabel(product.category)}
            </Link>
            <span>/</span>
            <span className="text-ink">{product.name}</span>
          </nav>
        </div>
      </div>

      <div className="container-page grid gap-10 py-8 lg:grid-cols-2 lg:gap-14 lg:py-12">
        {/* On desktop the photos stay in view while the details column scrolls. */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <ProductGallery images={product.images} name={product.name} badge={product.condition} />
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-faint">
            {product.brand} · {categoryLabel(product.category)}
          </p>
          <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={`badge ${CONDITION_STYLES[product.condition] ?? "bg-zinc-100 text-zinc-600"}`}>
              {product.condition}
            </span>
            <span
              className={`badge ${
                product.stock > 0
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200"
              }`}
            >
              {product.stock > 0 ? "Available" : "Sold"}
            </span>
            {product.rating != null && product.reviewCount > 0 && (
              <span className="flex items-center gap-1 text-xs text-muted">
                <StarIcon className="h-3.5 w-3.5 text-brand" />
                <span className="font-semibold text-ink">{product.rating.toFixed(1)}</span>(
                {product.reviewCount})
              </span>
            )}
            <span className="text-xs text-faint">Viewed {product.views} times</span>
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-ink sm:text-4xl">{formatAED(product.price)}</span>
            {product.oldPrice && product.oldPrice > product.price && (
              <span className="text-lg text-faint line-through">{formatAED(product.oldPrice)}</span>
            )}
          </div>
          <p className="mt-2 text-xs text-muted">
            Or {formatAED(Math.round(product.price / 4))} × 4 — interest-free with Tabby or Tamara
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
              Chat on WhatsApp
            </a>
            {product.stock > 0 ? (
              <ReserveForm slug={product.slug} productName={product.name} />
            ) : (
              <span className="btn btn-outline cursor-not-allowed opacity-60">Out of stock</span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <WishlistButton slug={product.slug} name={product.name} variant="full" className="flex-1" />
            <a
              href={`tel:${SITE.phoneHref}`}
              className="flex items-center gap-1.5 text-xs text-muted transition hover:text-brand"
            >
              <PhoneIcon className="h-3.5 w-3.5" />
              or call {SITE.phone}
            </a>
          </div>

          <ul className="mt-6 space-y-3 border-t border-line pt-6 text-sm text-ink-soft">
            <li className="flex items-start gap-2.5">
              <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              7-day warranty on every certified device
            </li>
            <li className="flex items-start gap-2.5">
              <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              Free pickup at our store in {SITE.city}
            </li>
            {settings.deliveryEnabled && (
              <li className="flex items-start gap-2.5">
                <TruckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                Delivery available — message us for details and fees
              </li>
            )}
          </ul>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <ConditionNote locale="en" condition={product.condition} />
            <BatteryMeter locale="en" battery={product.battery} />
          </div>

          {product.description && (
            <section className="mt-7 border-t border-line pt-6">
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Description</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{product.description}</p>
            </section>
          )}

          {product.features.length > 0 && (
            <section className="mt-7 border-t border-line pt-6">
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Features</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {product.features.map((feature) => (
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
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Specifications</h2>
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
          <h2 className="text-base font-semibold text-ink">Why buy from Swiss Technology</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              { icon: ShieldCheckIcon, title: "Inspected & graded", body: "Multi-point check before listing." },
              { icon: PackageIcon, title: "Honest condition", body: "The grade matches the device." },
              { icon: StarIcon, title: "Real support", body: "Talk to a person on WhatsApp." },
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
            <h2 className="text-2xl font-bold tracking-tight text-ink">You might also like</h2>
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
