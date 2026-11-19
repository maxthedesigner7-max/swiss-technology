"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useState, type ChangeEvent } from "react";
import { CategoryImageField } from "@/components/admin/category-image-field";
import { CampaignSlideBody, campaignSurface, heroSlideLayout } from "@/components/campaign-slide";
import Image from "@/components/image";
import { SparkleIcon } from "@/components/icons";
import { dictionaries } from "@/i18n/copy";
import { saveBanner, type BannerFormState } from "@/lib/actions/banners";
import { bannerChecks } from "@/lib/banner-checks";
import {
  BANNER_LIMITS,
  BANNER_LINKS,
  BANNER_THEMES,
  bannerTheme,
  parseUaeDateTime,
  type BannerFormValues,
  type BannerTheme,
} from "@/lib/banner-config";

export type { BannerFormValues } from "@/lib/banner-config";

type TextKey = Exclude<keyof BannerFormValues, "id" | "showCountdown" | "active">;

/** A small swatch of a banner for the list: its photo, or its colours with a sparkle. */
export function BannerSwatch({ theme, image }: { theme: string; image: string | null }) {
  const surface = campaignSurface(bannerTheme(theme), false);
  return (
    <span className="relative grid h-14 w-24 shrink-0 place-items-center overflow-hidden rounded-lg ring-1 ring-line" style={surface.style}>
      {image ? (
        <Image src={image} alt="" fill sizes="96px" className="object-cover" />
      ) : (
        <SparkleIcon className={`h-5 w-5 ${surface.dark ? "text-white" : "text-brand"}`} />
      )}
    </span>
  );
}

export function BannerForm({ initial, cancelHref }: { initial: BannerFormValues; cancelHref: string }) {
  const [state, action, pending] = useActionState<BannerFormState, FormData>(saveBanner, null);
  const [values, setValues] = useState<BannerFormValues>(initial);
  const [lang, setLang] = useState<"en" | "ar">("en");

  const text = (key: TextKey) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const ar = lang === "ar";
  const hero = dictionaries[lang].hero;
  const theme = bannerTheme(values.theme);
  const surface = campaignSurface(theme, ar);
  const endsAt = parseUaeDateTime(values.endsAt);
  const pick = (en: string, arabic: string) => (ar && arabic.trim() ? arabic : en).trim() || null;
  // The storefront reads the shape of our own photos on the server; the preview measures the same files in the browser.
  const [measured, setMeasured] = useState<{ src: string; width: number; height: number } | null>(null);
  useEffect(() => {
    const src = values.image;
    if (!src.startsWith("/") || src.startsWith("//")) return;
    const probe = new window.Image();
    probe.onload = () => setMeasured({ src, width: probe.naturalWidth, height: probe.naturalHeight });
    probe.src = src;
    return () => {
      probe.onload = null;
    };
  }, [values.image]);

  const preview = {
    eyebrow: pick(values.eyebrow, values.eyebrowAr),
    title: pick(values.title, values.titleAr) ?? "Your headline",
    subtitle: pick(values.subtitle, values.subtitleAr),
    ctaLabel: pick(values.ctaLabel, values.ctaLabelAr),
    href: values.href,
    image: values.image || null,
    imageRatio: measured && measured.src === values.image ? measured.width / measured.height : null,
    theme,
    countdownTo: values.showCountdown && endsAt ? endsAt.toISOString() : null,
  };

  const checks = bannerChecks({
    eyebrow: values.eyebrow,
    title: values.title,
    titleAr: values.titleAr,
    subtitle: values.subtitle,
    ctaLabel: values.ctaLabel,
    image: values.image,
    imageSize: measured && measured.src === values.image ? { width: measured.width, height: measured.height } : null,
  });

  const field = (key: TextKey, label: string, options: { limit: number; arabic?: boolean; required?: boolean; placeholder?: string; long?: boolean }) => {
    const id = `banner-${values.id ?? "new"}-${key}`;
    const shared = {
      id,
      name: key,
      value: values[key],
      onChange: text(key),
      maxLength: options.limit,
      required: options.required,
      placeholder: options.placeholder,
      dir: options.arabic ? ("rtl" as const) : undefined,
      className: "field",
      onFocus: () => setLang(options.arabic ? "ar" : "en"),
    };
    return (
      <div>
        <label className="label" htmlFor={id}>
          {label}
        </label>
        {options.long ? <textarea {...shared} rows={2} /> : <input {...shared} />}
      </div>
    );
  };

  return (
    <form
      // Submitted by hand rather than with action={…}: React resets a form after
      // its action runs, which would quietly untick the checkboxes after an error.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-5"
    >
      {values.id && <input type="hidden" name="id" value={values.id} />}

      {state?.error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      {/* Live preview -------------------------------------------------- */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Preview on the home page</p>
          <div className="inline-flex rounded-lg border border-line bg-white p-0.5 text-xs font-semibold">
            {(["en", "ar"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setLang(option)}
                aria-pressed={lang === option}
                className={`rounded-md px-2.5 py-1 transition ${lang === option ? "bg-ink text-white" : "text-ink-soft hover:text-ink"}`}
              >
                {option === "en" ? "English" : "العربية"}
              </button>
            ))}
          </div>
        </div>
        <div
          dir={ar ? "rtl" : "ltr"}
          className={`relative isolate overflow-hidden rounded-lg sm:h-[340px] ${heroSlideLayout(Boolean(preview.image))}`}
          style={surface.style}
        >
          <CampaignSlideBody banner={preview} ctaFallback={hero.shopNow} labels={hero} preview />
        </div>
        <p className="mt-1.5 text-xs text-faint">
          Arabic visitors see the Arabic text; any Arabic box left empty shows the English instead. On phones the photo sits on top.
        </p>
        {checks.length > 0 && (
          <ul aria-label="Checks" className="mt-3 space-y-1.5 rounded-xl border border-line bg-white p-3 text-xs">
            {checks.map((check) => (
              <li key={check.text} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className={`mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white ${
                    check.level === "warn" ? "bg-amber-500" : check.level === "ok" ? "bg-emerald-500" : "bg-zinc-400"
                  }`}
                >
                  {check.level === "warn" ? "!" : check.level === "ok" ? "✓" : "i"}
                </span>
                <span className={check.level === "warn" ? "text-amber-800" : "text-ink-soft"}>
                  <span className="sr-only">{check.level === "warn" ? "Check: " : check.level === "ok" ? "Fine: " : "Note: "}</span>
                  {check.text}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Text ---------------------------------------------------------- */}
      <section className="card p-5">
        <h3 className="text-sm font-semibold text-ink">Message</h3>
        <div className="mt-4 grid gap-x-5 gap-y-3 md:grid-cols-2">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted">English</p>
            {field("eyebrow", "Small label (optional)", { limit: BANNER_LIMITS.eyebrow, placeholder: "e.g. White Friday" })}
            {field("title", "Headline", { limit: BANNER_LIMITS.title, required: true, placeholder: "e.g. White Friday deals on graded tech" })}
            {field("subtitle", "Supporting line (optional)", { limit: BANNER_LIMITS.subtitle, long: true })}
            {field("ctaLabel", "Button text (optional)", { limit: BANNER_LIMITS.ctaLabel, placeholder: "Shop now" })}
          </div>
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted">Arabic</p>
            {field("eyebrowAr", "Small label", { limit: BANNER_LIMITS.eyebrow, arabic: true, placeholder: "مثال: الجمعة البيضاء" })}
            {field("titleAr", "Headline", { limit: BANNER_LIMITS.title, arabic: true, placeholder: "يظهر النص الإنجليزي إن تُرك فارغًا" })}
            {field("subtitleAr", "Supporting line", { limit: BANNER_LIMITS.subtitle, arabic: true, long: true })}
            {field("ctaLabelAr", "Button text", { limit: BANNER_LIMITS.ctaLabel, arabic: true, placeholder: "تسوّق الآن" })}
          </div>
        </div>
      </section>

      {/* Look and link ---------------------------------------------------- */}
      <section className="card p-5">
        <h3 className="text-sm font-semibold text-ink">Link and look</h3>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div>
            <label className="label" htmlFor={`banner-${values.id ?? "new"}-href`}>
              Where the button goes
            </label>
            <input
              id={`banner-${values.id ?? "new"}-href`}
              name="href"
              value={values.href}
              onChange={text("href")}
              maxLength={BANNER_LIMITS.href}
              required
              className="field font-mono text-xs"
              placeholder="/shop?deals=1&sort=discount"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {BANNER_LINKS.map((link) => (
                <button
                  key={link.href}
                  type="button"
                  onClick={() => setValues((current) => ({ ...current, href: link.href }))}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                    values.href === link.href ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-soft hover:border-ink/30"
                  }`}
                >
                  {link.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-faint">
              A page on this site (copy it from the address bar — a category is /shop?category=laptops, a product is
              /products/its-name) or any https:// link. Arabic visitors are sent to the Arabic page.
            </p>
          </div>
          <div className="space-y-4">
            <div>
              <p className="label">Photo (optional)</p>
              <CategoryImageField
                initial={values.image || null}
                label="Banner photo"
                placeholder="Text only"
                onChange={(url) => setValues((current) => ({ ...current, image: url }))}
              />
              <p className="mt-1.5 text-xs text-faint">
                A wide photo, at least 1200 px across (about 1200 × 800), looks sharp on every screen. Without one the text fills the banner.
              </p>
            </div>
            <fieldset>
              <legend className="label">Colours</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {BANNER_THEMES.map((option) => {
                  const swatch = campaignSurface(option.key as BannerTheme, false);
                  const checked = theme === option.key;
                  return (
                    <label
                      key={option.key}
                      title={option.hint}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2 text-xs font-semibold transition ${
                        checked ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink/30"
                      }`}
                    >
                      <input
                        type="radio"
                        name="theme"
                        value={option.key}
                        checked={checked}
                        onChange={() => setValues((current) => ({ ...current, theme: option.key }))}
                        className="sr-only"
                      />
                      <span className="h-6 w-6 shrink-0 rounded-md ring-1 ring-line" style={swatch.style} />
                      {option.label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>
        </div>
      </section>

      {/* Schedule -------------------------------------------------------- */}
      <section className="card p-5">
        <h3 className="text-sm font-semibold text-ink">When it shows</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1fr_1.2fr] md:items-end">
          <div>
            <label className="label" htmlFor={`banner-${values.id ?? "new"}-starts`}>
              Starts (UAE time)
            </label>
            <input
              id={`banner-${values.id ?? "new"}-starts`}
              type="datetime-local"
              name="startsAt"
              value={values.startsAt}
              onChange={text("startsAt")}
              className="field"
            />
          </div>
          <div>
            <label className="label" htmlFor={`banner-${values.id ?? "new"}-ends`}>
              Ends (UAE time)
            </label>
            <input
              id={`banner-${values.id ?? "new"}-ends`}
              type="datetime-local"
              name="endsAt"
              value={values.endsAt}
              onChange={text("endsAt")}
              className="field"
            />
          </div>
          <div className="space-y-2 pb-1">
            <label className="flex cursor-pointer items-start gap-2 text-sm text-ink">
              <input
                type="checkbox"
                name="showCountdown"
                checked={values.showCountdown}
                onChange={(event) => setValues((current) => ({ ...current, showCountdown: event.target.checked }))}
                className="mt-0.5 h-4 w-4 accent-brand"
              />
              <span>Show a countdown to the end</span>
            </label>
            <label className="flex cursor-pointer items-start gap-2 text-sm text-ink">
              <input
                type="checkbox"
                name="active"
                checked={values.active}
                onChange={(event) => setValues((current) => ({ ...current, active: event.target.checked }))}
                className="mt-0.5 h-4 w-4 accent-brand"
              />
              <span>Switched on</span>
            </label>
          </div>
        </div>
        <div className="mt-5 rounded-lg border border-line bg-surface/60 p-4">
          <label className="label" htmlFor={`banner-${values.id ?? "new"}-sale`}>
            Store-wide sale while this banner is live (optional)
          </label>
          <div className="flex items-center gap-2">
            <input
              id={`banner-${values.id ?? "new"}-sale`}
              type="number"
              name="salePercent"
              min={1}
              max={90}
              step={1}
              inputMode="numeric"
              value={values.salePercent}
              onChange={text("salePercent")}
              className="field w-24"
              placeholder="—"
            />
            <span className="text-sm text-ink-soft">% off every in-stock product</span>
          </div>
          <p className="mt-2 text-xs text-faint">
            Prices drop by this much — shown with the normal price crossed out and charged at checkout — from the start
            date until the end date, then go back by themselves. Leave empty for a banner without a sale.
          </p>
        </div>
        <p className="mt-2 text-xs text-faint">
          Leave the dates empty to show it until you switch it off. A banner with dates appears and disappears by itself.
        </p>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "Saving…" : values.id ? "Save banner" : "Add banner"}
        </button>
        <Link href={cancelHref} className="btn btn-outline">
          Cancel
        </Link>
      </div>
    </form>
  );
}
