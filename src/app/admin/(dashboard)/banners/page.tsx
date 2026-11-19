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
  parseUaeDateTime,
  toUaeInput,
  type BannerFormValues,
  type BannerStatus,
} from "@/lib/banner-config";
import { prisma } from "@/lib/db";
import { HERO_MAX_CAMPAIGNS, HERO_MAX_SLIDES, pickOfTheDay } from "@/lib/hero-slides";
import { uaeDay } from "@/lib/hero-stats";
import { getAllActiveProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Home banners — Admin" };

type SearchParams = { saved?: string; deleted?: string; error?: string; new?: string; preset?: string; edit?: string };

const STATUS: Record<BannerStatus, { label: string; className: string }> = {
  live: { label: "Live now", className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" },
  scheduled: { label: "Scheduled", className: "bg-sky-50 text-sky-700 ring-1 ring-sky-200" },
  ended: { label: "Ended", className: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200" },
  off: { label: "Off", className: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200" },
};

/** The last 30 days of banner counts. */
const STATS_DAYS = 30;

const dayFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", day: "numeric", month: "short", year: "numeric" });

type SlideCount = { key: string; views: number; clicks: number; phoneViews: number };

export default async function AdminBannersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePermission("discounts");
  const params = await searchParams;
  const now = new Date();

  const since = uaeDay(new Date(now.getTime() - (STATS_DAYS - 1) * 86_400_000));
  const [banners, featured, catalogue, grouped] = await Promise.all([
    prisma.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.product.count({ where: { status: "active", featured: true, stock: { gt: 0 } } }),
    getAllActiveProducts().catch(() => []),
    // Null when the table isn't there yet (a release that runs before its migration): the page just says no counts yet.
    prisma.heroStat
      .groupBy({ by: ["slideKey", "device"], where: { day: { gte: since } }, _sum: { impressions: true, clicks: true } })
      .catch(() => null),
  ]);
  const live = banners.filter((banner) => bannerStatus(banner, now) === "live");
  const pick = pickOfTheDay(catalogue, now);

  const counts = new Map<string, SlideCount>();
  for (const row of grouped ?? []) {
    const entry = counts.get(row.slideKey) ?? { key: row.slideKey, views: 0, clicks: 0, phoneViews: 0 };
    entry.views += row._sum.impressions ?? 0;
    entry.clicks += row._sum.clicks ?? 0;
    if (row.device === "mobile") entry.phoneViews += row._sum.impressions ?? 0;
    counts.set(row.slideKey, entry);
  }
  const countRows = [...counts.values()].sort((a, b) => b.views - a.views).slice(0, 12);
  const productNames = new Map(
    (
      await prisma.product
        .findMany({
          where: { slug: { in: countRows.filter((row) => row.key.startsWith("product:")).map((row) => row.key.slice(8)) } },
          select: { slug: true, name: true },
        })
        .catch(() => [])
    ).map((product) => [product.slug, product.name]),
  );
  const slideLabel = (key: string): string => {
    if (key.startsWith("banner:")) {
      const banner = banners.find((entry) => entry.id === key.slice(7));
      return banner ? banner.title : "A deleted banner";
    }
    return productNames.get(key.slice(8)) ?? key.slice(8);
  };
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
              Campaign slides at the top of the home page, in English and Arabic. They show first, in the order below,
              while they&apos;re switched on and inside their dates (UAE time). The banner holds at most {HERO_MAX_SLIDES}{" "}
              slides, and at most {HERO_MAX_CAMPAIGNS} of them campaigns.
            </p>
          </div>
          {!adding && (
            <Link href="/admin/banners?new=1" className="btn btn-primary">
              <PlusIcon className="h-4 w-4" />
              New banner
            </Link>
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
                Showing now: {live.slice(0, HERO_MAX_CAMPAIGNS).map((banner) => `“${banner.title}”`).join(", ")}
                {live.length > HERO_MAX_CAMPAIGNS && ` (only the first ${HERO_MAX_CAMPAIGNS} live banners show)`}, then the
                featured products.
              </>
            ) : (
              <>
                No banner is live, so the slider opens with today&apos;s pick of the day
                {pick ? <> (“{pick.name}”, a different well-priced device each day)</> : null} and then the featured products.
              </>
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

        {!adding && presets.length > 0 && (
          <details className="card group overflow-hidden" open={banners.length === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 text-sm font-semibold text-ink">
              <span className="flex items-center gap-2">
                <SparkleIcon className="h-4 w-4 text-brand" />
                Campaign calendar: ready-made banners for the UAE year
              </span>
              <span className="text-xs font-medium text-muted group-open:hidden">Show</span>
              <span className="hidden text-xs font-medium text-muted group-open:inline">Hide</span>
            </summary>
            <ul className="divide-y divide-line border-t border-line">
              {presets.map((entry) => {
                const starts = parseUaeDateTime(entry.values.startsAt);
                const ends = parseUaeDateTime(entry.values.endsAt);
                const running = starts !== null && starts <= now;
                const daysAway = starts ? Math.max(0, Math.ceil((starts.getTime() - now.getTime()) / 86_400_000)) : 0;
                return (
                  <li key={entry.key} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-2.5 text-sm">
                    <span className="min-w-[10rem] font-semibold text-ink">{entry.label}</span>
                    <span className="text-xs text-muted">
                      {starts && ends ? `${dayFormat.format(starts)} – ${dayFormat.format(ends)}` : "Dates to set"}
                    </span>
                    <span className="flex flex-1 flex-wrap items-center gap-1.5">
                      {running ? (
                        <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">Running now</span>
                      ) : (
                        <span className="badge bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200">
                          In {daysAway} day{daysAway === 1 ? "" : "s"}
                        </span>
                      )}
                      {entry.approximate && (
                        <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">Check the dates</span>
                      )}
                    </span>
                    <Link href={`/admin/banners?preset=${entry.key}`} className="btn btn-outline px-3 py-1.5 text-xs">
                      Use this
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="border-t border-line bg-surface/60 px-5 py-2.5 text-xs text-muted">
              Each one opens the add form filled in, in English and Arabic, with its dates. Only White Friday and National Day
              start a store-wide sale; the rest are messages. Dates that follow the moon or the festival&apos;s own calendar
              are marked so you check them first.
            </p>
          </details>
        )}

        {banners.length === 0 && !adding && (
          <div className="grid place-items-center rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
            <SparkleIcon className="h-6 w-6 text-brand" />
            <h2 className="mt-3 text-base font-semibold text-ink">No banners yet</h2>
            <p className="mt-1 max-w-md text-sm text-muted">
              Start from the campaign calendar above, or make your own. Schedule it ahead and it appears and disappears
              by itself.
            </p>
          </div>
        )}

        <section className="space-y-3">
          {banners.map((banner, index) => {
            const status = bannerStatus(banner, now);
            const editing = params.edit === banner.id;
            const hiddenByLimit = status === "live" && live.indexOf(banner) >= HERO_MAX_CAMPAIGNS;
            return (
              <article key={banner.id} className={`card overflow-hidden ${status === "live" ? "" : "opacity-90"}`}>
                <div className="flex flex-wrap items-center gap-4 px-5 py-3">
                  <BannerSwatch theme={banner.theme} image={banner.image} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-faint">#{index + 1}</span>
                      <span className="truncate text-sm font-semibold text-ink">{banner.title}</span>
                      <span className={`badge ${STATUS[status].className}`}>{STATUS[status].label}</span>
                      {hiddenByLimit && (
                        <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                          Not shown: {HERO_MAX_CAMPAIGNS} campaigns at most
                        </span>
                      )}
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

        {!adding && (
          <section className="card overflow-hidden">
            <div className="px-5 py-4">
              <h2 className="text-base font-semibold text-ink">How the banner is doing</h2>
              <p className="mt-1 max-w-3xl text-xs text-muted">
                The last {STATS_DAYS} days. A slide counts as seen once it has been on screen for a second, and a click is a tap on
                anything in it. Counts are anonymous (nothing about the visitor is kept); you and robots aren&apos;t counted.
              </p>
            </div>
            {grouped === null ? (
              <p className="border-t border-line px-5 py-4 text-sm text-muted">
                Counting starts once the latest update is live on the site.
              </p>
            ) : countRows.length === 0 ? (
              <p className="border-t border-line px-5 py-4 text-sm text-muted">No visits counted yet. Check back tomorrow.</p>
            ) : (
              <div className="overflow-x-auto border-t border-line">
                <table className="w-full min-w-[34rem] text-sm">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase tracking-wide text-muted">
                      <th className="px-5 py-2 font-semibold">Slide</th>
                      <th className="px-3 py-2 text-right font-semibold">Seen</th>
                      <th className="px-3 py-2 text-right font-semibold">Clicks</th>
                      <th className="px-3 py-2 text-right font-semibold">Click rate</th>
                      <th className="px-5 py-2 text-right font-semibold">Seen on phones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {countRows.map((row) => (
                      <tr key={row.key}>
                        <td className="max-w-[18rem] truncate px-5 py-2 font-medium text-ink">
                          {slideLabel(row.key)}
                          <span className="ms-2 text-xs font-normal text-faint">{row.key.startsWith("banner:") ? "campaign" : "device"}</span>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{row.views.toLocaleString("en")}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{row.clicks.toLocaleString("en")}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {row.views > 0 ? `${((row.clicks / row.views) * 100).toFixed(1)}%` : "—"}
                        </td>
                        <td className="px-5 py-2 text-right tabular-nums">
                          {row.views > 0 ? `${Math.round((row.phoneViews / row.views) * 100)}%` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}
