import type { Metadata } from "next";
import Link from "next/link";
import { BannerForm, BannerSwatch } from "@/components/admin/banner-form";
import { ConfirmButton } from "@/components/admin/form-controls";
import { ExternalLinkIcon, PencilIcon, PlusIcon, SparkleIcon, TrashIcon } from "@/components/icons";
import { deleteBanner, moveBanner, toggleBanner } from "@/lib/actions/banners";
import { requirePermission } from "@/lib/auth";
import {
  bannerPresets,
  bannerStatus,
  EMPTY_BANNER,
  formatUae,
  toUaeInput,
  type BannerFormValues,
  type BannerStatus,
} from "@/lib/banner-config";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Home banners — Admin" };

type SearchParams = { saved?: string; deleted?: string; error?: string; new?: string; preset?: string; edit?: string };

const STATUS: Record<BannerStatus, { label: string; className: string }> = {
  live: { label: "Live now", className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" },
  scheduled: { label: "Scheduled", className: "bg-sky-50 text-sky-700 ring-1 ring-sky-200" },
  ended: { label: "Ended", className: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200" },
  off: { label: "Off", className: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200" },
};

/** Campaigns shown before the featured products (see HomeHero). */
const MAX_CAMPAIGNS = 4;

export default async function AdminBannersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePermission("discounts");
  const params = await searchParams;
  const now = new Date();

  const [banners, featured] = await Promise.all([
    prisma.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.product.count({ where: { status: "active", featured: true, stock: { gt: 0 } } }),
  ]);
  const live = banners.filter((banner) => bannerStatus(banner, now) === "live");
  const sale = Math.max(0, ...live.map((banner) => banner.salePercent ?? 0));
  const presets = bannerPresets(now);
  const preset = presets.find((entry) => entry.key === params.preset);
  const adding = Boolean(params.new || preset);

  const toForm = (banner: (typeof banners)[number]): BannerFormValues => ({
    id: banner.id,
    title: banner.title,
    titleAr: banner.titleAr ?? "",
    eyebrow: banner.eyebrow ?? "",
    eyebrowAr: banner.eyebrowAr ?? "",
    subtitle: banner.subtitle ?? "",
    subtitleAr: banner.subtitleAr ?? "",
    ctaLabel: banner.ctaLabel ?? "",
    ctaLabelAr: banner.ctaLabelAr ?? "",
    href: banner.href,
    image: banner.image ?? "",
    theme: banner.theme,
    startsAt: toUaeInput(banner.startsAt),
    endsAt: toUaeInput(banner.endsAt),
    showCountdown: banner.showCountdown,
    active: banner.active,
    salePercent: banner.salePercent ? String(banner.salePercent) : "",
  });

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="flex flex-wrap items-end justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Home banners</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              Campaign slides at the top of the home page, in English and Arabic. They show ahead of the featured
              products, in the order below, while they&apos;re switched on and inside their dates (UAE time).
            </p>
          </div>
          {!adding && (
            <div className="flex flex-wrap gap-2">
              <Link href="/admin/banners?new=1" className="btn btn-primary">
                <PlusIcon className="h-4 w-4" />
                New banner
              </Link>
              {presets.map((entry) => (
                <Link key={entry.key} href={`/admin/banners?preset=${entry.key}`} className="btn btn-outline">
                  <SparkleIcon className="h-4 w-4 text-brand" />
                  {entry.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {params.error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {params.error}
          </p>
        )}
        {params.saved && !params.error && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Saved &ldquo;{params.saved}&rdquo;. The home page shows the change straight away.
          </p>
        )}
        {params.deleted && !params.error && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Deleted &ldquo;{params.deleted}&rdquo;.
          </p>
        )}

        {adding ? (
          <section>
            <h2 className="mb-3 text-base font-semibold text-ink">
              {preset ? `New banner: ${preset.label}` : "New banner"}
            </h2>
            {preset && (
              <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                A starting point — check the wording and dates before saving. If the banner promises deals, give some
                products an old price (Products → edit → Old price) so the Deals page has something to show.
              </p>
            )}
            <BannerForm initial={preset ? { ...EMPTY_BANNER, ...preset.values } : EMPTY_BANNER} cancelHref="/admin/banners" />
          </section>
        ) : (
          <p className="rounded-xl border border-line bg-surface/60 px-4 py-3 text-sm text-ink-soft">
            {live.length > 0 ? (
              <>
                Showing now: {live.slice(0, MAX_CAMPAIGNS).map((banner) => `“${banner.title}”`).join(", ")}
                {live.length > MAX_CAMPAIGNS && ` (only the first ${MAX_CAMPAIGNS} live banners show)`}, then the featured
                products.
              </>
            ) : (
              <>No banner is live, so the slider shows featured products only.</>
            )}{" "}
            {featured} featured product{featured === 1 ? " is" : "s are"} in stock.{" "}
            {sale > 0 && (
              <strong className="font-semibold text-brand">A {sale}% store-wide sale is running now. </strong>
            )}
            <Link href="/" target="_blank" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
              Open the home page
              <ExternalLinkIcon className="h-3.5 w-3.5" />
            </Link>
          </p>
        )}

        {banners.length === 0 && !adding && (
          <div className="grid place-items-center rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
            <SparkleIcon className="h-6 w-6 text-brand" />
            <h2 className="mt-3 text-base font-semibold text-ink">No banners yet</h2>
            <p className="mt-1 max-w-md text-sm text-muted">
              Start from a seasonal preset above, or make your own. Schedule it ahead and it appears and disappears by
              itself.
            </p>
          </div>
        )}

        <section className="space-y-3">
          {banners.map((banner, index) => {
            const status = bannerStatus(banner, now);
            const editing = params.edit === banner.id;
            return (
              <article key={banner.id} className={`card overflow-hidden ${status === "live" ? "" : "opacity-90"}`}>
                <div className="flex flex-wrap items-center gap-4 px-5 py-3">
                  <BannerSwatch theme={banner.theme} image={banner.image} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-faint">#{index + 1}</span>
                      <span className="truncate text-sm font-semibold text-ink">{banner.title}</span>
                      <span className={`badge ${STATUS[status].className}`}>{STATUS[status].label}</span>
                      {banner.salePercent ? (
                        <span className="badge bg-brand text-white">{banner.salePercent}% off sale</span>
                      ) : null}
                      {banner.showCountdown && <span className="badge bg-red-50 text-red-700 ring-1 ring-red-200">Countdown</span>}
                      {!banner.titleAr && <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">No Arabic headline</span>}
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {banner.startsAt || banner.endsAt ? (
                        <>
                          {banner.startsAt ? formatUae(banner.startsAt) : "Now"} → {banner.endsAt ? formatUae(banner.endsAt) : "no end"}
                        </>
                      ) : (
                        "No dates — shows while switched on"
                      )}
                      <span className="mx-1.5 text-faint">·</span>
                      <span className="font-mono">{banner.href}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <form action={toggleBanner}>
                      <input type="hidden" name="id" value={banner.id} />
                      <button type="submit" className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:text-ink">
                        {banner.active ? "Switch off" : "Switch on"}
                      </button>
                    </form>
                    <Link
                      href={editing ? "/admin/banners" : `/admin/banners?edit=${banner.id}`}
                      className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white text-ink-soft transition hover:text-ink"
                      title="Edit"
                      aria-label={`Edit ${banner.title}`}
                    >
                      <PencilIcon className="h-4 w-4" />
                    </Link>
                    <form action={moveBanner}>
                      <input type="hidden" name="id" value={banner.id} />
                      <input type="hidden" name="direction" value="up" />
                      <button
                        type="submit"
                        disabled={index === 0}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white text-sm text-ink-soft transition hover:text-ink disabled:opacity-30"
                        title="Move up"
                        aria-label={`Move ${banner.title} up`}
                      >
                        ↑
                      </button>
                    </form>
                    <form action={moveBanner}>
                      <input type="hidden" name="id" value={banner.id} />
                      <input type="hidden" name="direction" value="down" />
                      <button
                        type="submit"
                        disabled={index === banners.length - 1}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white text-sm text-ink-soft transition hover:text-ink disabled:opacity-30"
                        title="Move down"
                        aria-label={`Move ${banner.title} down`}
                      >
                        ↓
                      </button>
                    </form>
                    <form action={deleteBanner}>
                      <input type="hidden" name="id" value={banner.id} />
                      <ConfirmButton
                        message={`Delete the banner "${banner.title}"? This cannot be undone.`}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-red-50 hover:text-red-600"
                        title="Delete banner"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </ConfirmButton>
                    </form>
                  </div>
                </div>
                {editing && (
                  <div className="border-t border-line bg-surface/40 p-5">
                    <BannerForm initial={toForm(banner)} cancelHref="/admin/banners" />
                  </div>
                )}
              </article>
            );
          })}
        </section>
      </div>
    </>
  );
}
