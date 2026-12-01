"use client";

import Image from "@/components/image";
import Link from "next/link";
import { useActionState, useState } from "react";
import { ImageManager } from "@/components/admin/image-manager";
import { FeatureList } from "@/components/admin/feature-list";
import { ImageIcon, StarIcon } from "@/components/icons";
import { saveProduct, type ProductFormState } from "@/lib/actions/products";
import { formatAED, slugify } from "@/lib/format";
import { categoryLabelIn, type CategoryInfo } from "@/lib/category-list";
import { CONDITION_STYLES, CONDITIONS } from "@/lib/site";

export type ProductFormValues = {
  id?: string;
  slug?: string;
  name: string;
  brand: string;
  category: string;
  condition: string;
  price: number;
  costPrice: number;
  oldPrice: number | null;
  storage: string | null;
  color: string | null;
  battery: string | null;
  processor: string | null;
  ram: string | null;
  graphics: string | null;
  screen: string | null;
  description: string;
  features: string[];
  descriptionAr: string | null;
  featuresAr: string[];
  colorAr: string | null;
  batteryAr: string | null;
  images: string[];
  stock: number;
  trackUnits: boolean;
  status: string;
  featured: boolean;
};

const EMPTY: ProductFormValues = {
  name: "",
  brand: "Apple",
  category: "iphone",
  condition: "Excellent",
  price: 0,
  costPrice: 0,
  oldPrice: null,
  storage: "",
  color: "",
  battery: "",
  processor: "",
  ram: "",
  graphics: "",
  screen: "",
  description: "",
  features: [],
  images: [],
  descriptionAr: null,
  featuresAr: [],
  colorAr: null,
  batteryAr: null,
  stock: 1,
  trackUnits: false,
  status: "active",
  featured: false,
};

const STATUS_OPTIONS = [
  { value: "active", label: "Active — visible in the shop" },
  { value: "draft", label: "Draft — hidden from customers" },
  { value: "sold", label: "Sold — kept for history" },
];

export function ProductForm({ product, categories }: { product?: ProductFormValues; categories: CategoryInfo[] }) {
  const values = product ?? { ...EMPTY, category: categories.find((entry) => entry.visible)?.key ?? categories[0]?.key ?? "" };
  const categoryLabel = (key: string) => categoryLabelIn(categories, key);
  const [state, action, pending] = useActionState<ProductFormState, FormData>(saveProduct, null);

  const [name, setName] = useState(values.name);
  const [brand, setBrand] = useState(values.brand);
  const [category, setCategory] = useState(values.category);
  const [condition, setCondition] = useState(values.condition);
  const [price, setPrice] = useState(values.price ? String(values.price) : "");
  const [costPrice, setCostPrice] = useState(values.costPrice ? String(values.costPrice) : "");
  const [oldPrice, setOldPrice] = useState(values.oldPrice ? String(values.oldPrice) : "");
  const [stock, setStock] = useState(String(values.stock));
  const [status, setStatus] = useState(values.status);
  const [featured, setFeatured] = useState(values.featured);
  const [images, setImages] = useState<string[]>(values.images);
  const [features, setFeatures] = useState<string[]>(values.features);
  const [featuresAr, setFeaturesAr] = useState<string[]>(values.featuresAr);

  const priceNumber = Number(price) || 0;
  const oldPriceNumber = Number(oldPrice) || 0;
  const costNumber = Number(costPrice) || 0;
  const margin = priceNumber - costNumber;
  const marginPct = priceNumber > 0 && costNumber > 0 ? Math.round((margin / priceNumber) * 100) : null;
  const discount =
    oldPriceNumber > priceNumber && priceNumber > 0
      ? Math.round(((oldPriceNumber - priceNumber) / oldPriceNumber) * 100)
      : 0;
  const stockNumber = Number(stock) || 0;
  const slug = values.slug ?? (slugify(name) || "your-product-name");

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1.7fr_1fr] xl:items-start">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <input type="hidden" name="features" value={JSON.stringify(features)} />

      <div className="space-y-6">
        {/* Images */}
        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Photos</h2>
              <p className="mt-1 text-xs text-muted">
                Upload straight from your computer, drag to reorder, and the first image becomes the cover.
              </p>
            </div>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand/8 text-brand">
              <ImageIcon className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4">
            <ImageManager value={images} onChange={setImages} />
          </div>
        </section>

        {/* Basics */}
        <section className="card p-5 sm:p-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Basics</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="label" htmlFor="name">
                Product name
              </label>
              <input
                id="name"
                name="name"
                className="field"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="iPhone 15 Pro Max 256GB"
                required
              />
              <p className="mt-1.5 text-[11px] text-faint">
                Storefront link: <span className="font-mono text-muted">/products/{slug}</span>
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="brand">
                  Brand
                </label>
                <input
                  id="brand"
                  name="brand"
                  className="field"
                  value={brand}
                  onChange={(event) => setBrand(event.target.value)}
                  list="brand-suggestions"
                  required
                />
                <datalist id="brand-suggestions">
                  {["Apple", "Samsung", "Google", "Xiaomi", "OnePlus", "Lenovo", "HP", "Dell", "Garmin", "Anker"].map(
                    (option) => (
                      <option key={option} value={option} />
                    ),
                  )}
                </datalist>
              </div>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="label" htmlFor="category">
                    Category
                  </label>
                  <Link href="/admin/categories" className="mb-1.5 text-[11px] font-semibold text-brand hover:underline">
                    Manage sections →
                  </Link>
                </div>
                <select
                  id="category"
                  name="category"
                  className="field"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {categories.map((entry) => (
                    <option key={entry.key} value={entry.key}>
                      {entry.name}
                      {entry.visible ? "" : " (hidden)"}
                    </option>
                  ))}
                  {category && !categories.some((entry) => entry.key === category) && (
                    <option value={category}>{categoryLabel(category)} (removed)</option>
                  )}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="condition">
                  Condition
                </label>
                <select
                  id="condition"
                  name="condition"
                  className="field"
                  value={condition}
                  onChange={(event) => setCondition(event.target.value)}
                >
                  {CONDITIONS.map((entry) => (
                    <option key={entry} value={entry}>
                      {entry}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="label" htmlFor="description">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={5}
                className="field resize-y"
                defaultValue={values.description}
                placeholder="How the device looks, what's included, anything to flag."
              />
              <p className="mt-1.5 text-[11px] text-faint">
                Shown on the product page under the gallery — a couple of friendly sentences work best.
              </p>
            </div>
          </div>

          {/* Arabic copy */}
          <div className="mt-6 border-t border-line pt-6" dir="rtl">
            <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">
              Arabic copy
              <span className="ml-2 text-[11px] font-normal normal-case tracking-normal text-faint">
                shown on the Arabic storefront
              </span>
            </h3>
            <div className="mt-4 grid gap-4">
              <div>
                <label className="label" htmlFor="descriptionAr">
                  الوصف
                </label>
                <textarea
                  id="descriptionAr"
                  name="descriptionAr"
                  rows={4}
                  className="field resize-y text-right"
                  defaultValue={values.descriptionAr ?? ""}
                  placeholder="وصف الجهاز بالعربية"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="colorAr">
                    اللون
                  </label>
                  <input
                    id="colorAr"
                    name="colorAr"
                    className="field text-right"
                    defaultValue={values.colorAr ?? ""}
                    placeholder="أرجواني غامق"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="batteryAr">
                    صحة البطارية
                  </label>
                  <input
                    id="batteryAr"
                    name="batteryAr"
                    className="field text-right"
                    defaultValue={values.batteryAr ?? ""}
                    placeholder="91%"
                  />
                </div>
              </div>
              <div>
                <label className="label">المميزات</label>
                <FeatureList value={featuresAr} onChange={setFeaturesAr} />
              </div>
              <p className="text-[11px] text-faint">
                Leave a field empty and the Arabic page falls back to the English copy.
              </p>
            </div>
          </div>
        </section>

        {/* Specifications */}
        <section className="card p-5 sm:p-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Specifications</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="storage">
                Storage
              </label>
              <input
                id="storage"
                name="storage"
                className="field"
                defaultValue={values.storage ?? ""}
                placeholder="256GB"
              />
            </div>
            <div>
              <label className="label" htmlFor="color">
                Colour
              </label>
              <input
                id="color"
                name="color"
                className="field"
                defaultValue={values.color ?? ""}
                placeholder="Deep Purple"
              />
            </div>
            <div>
              <label className="label" htmlFor="battery">
                Battery health
              </label>
              <input
                id="battery"
                name="battery"
                className="field"
                defaultValue={values.battery ?? ""}
                placeholder="91%"
              />
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <h3 className="text-xs font-semibold text-ink">Computer specs</h3>
            <p className="mt-0.5 text-xs text-faint">
              For laptops, desktops and other computers. Leave empty for phones and accessories. Shoppers can filter the shop
              by processor family and RAM.
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="processor">
                  Processor
                </label>
                <input
                  id="processor"
                  name="processor"
                  className="field"
                  maxLength={80}
                  defaultValue={values.processor ?? ""}
                  placeholder="Intel Core i7-1165G7 / Apple M3 Pro"
                />
              </div>
              <div>
                <label className="label" htmlFor="ram">
                  RAM
                </label>
                <input id="ram" name="ram" className="field" maxLength={40} defaultValue={values.ram ?? ""} placeholder="16GB DDR4" />
              </div>
              <div>
                <label className="label" htmlFor="graphics">
                  Graphics
                </label>
                <input
                  id="graphics"
                  name="graphics"
                  className="field"
                  maxLength={80}
                  defaultValue={values.graphics ?? ""}
                  placeholder="NVIDIA RTX 3060 6GB / Intel Iris Xe"
                />
              </div>
              <div>
                <label className="label" htmlFor="screen">
                  Screen
                </label>
                <input
                  id="screen"
                  name="screen"
                  className="field"
                  maxLength={60}
                  defaultValue={values.screen ?? ""}
                  placeholder='15.6" Full HD 144Hz'
                />
              </div>
            </div>
          </div>

          <div className="mt-5">
            <label className="label">Highlights</label>
            <FeatureList value={features} onChange={setFeatures} />
          </div>
        </section>
      </div>

      {/* Sidebar */}
      <div className="space-y-6 xl:sticky xl:top-6">
        {/* Live preview */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 className="text-sm font-semibold text-ink">Storefront preview</h2>
            <span className="text-[11px] text-faint">how it appears in the shop</span>
          </div>
          <div className="relative aspect-[4/3] bg-surface">
            {images[0] ? (
              <Image src={images[0]} alt="" fill sizes="400px" className="object-cover" />
            ) : (
              <span className="grid h-full place-items-center text-faint">
                <ImageIcon className="h-8 w-8" />
              </span>
            )}
            <div className="absolute left-3 top-3 flex gap-1.5">
              <span className={`badge ${CONDITION_STYLES[condition] ?? "bg-zinc-100 text-zinc-600"}`}>
                {condition}
              </span>
              {featured && (
                <span className="badge bg-ink text-white">
                  <StarIcon className="h-3 w-3" /> Featured
                </span>
              )}
            </div>
          </div>
          <div className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-faint">
              {brand || "Brand"} · {categoryLabel(category)}
            </p>
            <p className="mt-1.5 line-clamp-2 text-sm font-semibold text-ink">
              {name || "Product name"}
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <span className="text-lg font-bold text-ink">
                {priceNumber > 0 ? formatAED(priceNumber) : "AED —"}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-sm text-faint line-through">{formatAED(oldPriceNumber)}</span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                    −{discount}%
                  </span>
                </>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
              <span>{[values.storage, values.color].filter(Boolean).join(" · ") || "Certified pre-owned"}</span>
              <span className={stockNumber > 0 ? "font-medium text-emerald-600" : "text-faint"}>
                {stockNumber > 0 ? "In stock" : "Sold"}
              </span>
            </div>
          </div>
        </section>

        {/* Pricing & stock */}
        <section className="card p-5 sm:p-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Pricing &amp; stock</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="label" htmlFor="price">
                Selling price
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-faint">
                  AED
                </span>
                <input
                  id="price"
                  name="price"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  className="field pl-11 text-base font-semibold"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="0"
                  required
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="costPrice">
                Cost price <span className="font-normal text-faint">(what you paid)</span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-faint">
                  AED
                </span>
                <input
                  id="costPrice"
                  name="costPrice"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  className="field pl-11"
                  value={costPrice}
                  onChange={(event) => setCostPrice(event.target.value)}
                  placeholder="Landed cost / trade-in value"
                />
              </div>
              {marginPct !== null ? (
                <p className={`mt-1.5 text-[11px] font-medium ${margin > 0 ? "text-emerald-600" : "text-red-600"}`}>
                  Margin {formatAED(margin)} · {marginPct}% of the selling price
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] text-faint">
                  Powers the dashboard profit card and the margin column in the list.
                </p>
              )}
            </div>

            <div>
              <label className="label" htmlFor="oldPrice">
                Compare-at price <span className="font-normal text-faint">(optional)</span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-faint">
                  AED
                </span>
                <input
                  id="oldPrice"
                  name="oldPrice"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  className="field pl-11"
                  value={oldPrice}
                  onChange={(event) => setOldPrice(event.target.value)}
                  placeholder="Shown struck-through"
                />
              </div>
              {discount > 0 && (
                <p className="mt-1.5 text-[11px] font-medium text-emerald-600">
                  Customers see a {discount}% saving.
                </p>
              )}
              {oldPriceNumber > 0 && oldPriceNumber <= priceNumber && (
                <p className="mt-1.5 text-[11px] text-amber-600">
                  Compare-at price should be higher than the selling price.
                </p>
              )}
            </div>

            <div>
              <label className="label" htmlFor="stock">
                Units in stock
              </label>
              {values.trackUnits ? (
                <div className="rounded-lg border border-line bg-surface/60 px-3 py-2.5">
                  <p className="text-sm text-muted">
                    Counted from the device records below — add a device to put one in stock.
                  </p>
                  <p className="mt-1 text-xs text-faint">
                    {stockNumber} device{stockNumber === 1 ? "" : "s"} on hand.
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStock(String(Math.max(0, stockNumber - 1)))}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line text-muted transition hover:border-faint hover:text-ink"
                    aria-label="Decrease stock"
                  >
                    −
                  </button>
                  <input
                    id="stock"
                    name="stock"
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    className="field text-center font-semibold"
                    value={stock}
                    onChange={(event) => setStock(event.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setStock(String(stockNumber + 1))}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line text-muted transition hover:border-faint hover:text-ink"
                    aria-label="Increase stock"
                  >
                    +
                  </button>
                </div>
              )}
              {stockNumber === 0 && (
                <p className="mt-1.5 text-[11px] text-amber-600">
                  Zero stock shows the device as sold on the storefront.
                </p>
              )}
            </div>
          </div>

          <label className="mt-4 flex items-start gap-3 rounded-xl border border-line bg-surface/60 p-3">
            <input
              type="checkbox"
              name="trackUnits"
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#f10e0e]"
              defaultChecked={values.trackUnits}
            />
            <span>
              <span className="block text-sm font-semibold text-ink">Track each device individually</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                Record the serial / IMEI of every physical device. Serials are attached to the order when
                the device is sold, printed on the invoice and can be looked up later for warranty claims.
              </span>
            </span>
          </label>
        </section>

        {/* Visibility */}
        <section className="card p-5 sm:p-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Visibility</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="label" htmlFor="status">
                Status
              </label>
              <select
                id="status"
                name="status"
                className="field"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-start gap-2.5 rounded-lg border border-line p-3 text-sm text-ink-soft">
              <input
                type="checkbox"
                name="featured"
                checked={featured}
                onChange={(event) => setFeatured(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-line accent-[#f10e0e]"
              />
              <span>
                Feature on the home page
                <span className="mt-0.5 block text-xs text-faint">
                  Shown in the spotlight row at the top of the storefront.
                </span>
              </span>
            </label>
          </div>
        </section>

        {state?.error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
        )}

        <div className="card space-y-2 p-4">
          <button type="submit" className="btn btn-primary w-full" disabled={pending}>
            {pending ? "Saving…" : values.id ? "Save changes" : "Create product"}
          </button>
          <Link href="/admin/products" className="btn btn-outline w-full">
            Cancel
          </Link>
          {values.id && values.slug && (
            <Link
              href={`/products/${values.slug}`}
              target="_blank"
              className="block pt-1 text-center text-xs font-medium text-muted transition hover:text-brand"
            >
              View live product page →
            </Link>
          )}
        </div>
      </div>
    </form>
  );
}
