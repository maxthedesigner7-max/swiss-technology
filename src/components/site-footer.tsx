"use client";

import { useCategories, useCategoryLabel } from "@/components/categories-provider";
import Image from "@/components/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { GlowBackdrop } from "@/components/premium";
import { MAPS_DIRECTIONS_URL, MAPS_PLACE_URL, otherLanguagePath, SITE, whatsappLink } from "@/lib/site";
import { useCopy } from "@/i18n/provider";

export function SiteFooter() {
  const year = new Date().getFullYear();
  const copy = useCopy();
  const base = copy.base;
  const pathname = usePathname();
  const categories = useCategories();
  const categoryLabel = useCategoryLabel();
  // The home page ends with its own call to action, so it skips this one.
  const showCta = pathname !== "/" && pathname !== "/ar";

  return (
    <footer className="mt-20 print:hidden">
      {/* Call to action: talk to us, or come and see the store. */}
      {showCta && (
      <div className="container-page relative z-10 -mb-16">
        <div data-reveal className="hero-glow relative overflow-hidden rounded-3xl px-6 py-9 text-white shadow-2xl shadow-brand-ink/30 sm:px-10 sm:py-11">
          <GlowBackdrop dark />
          <div className="shine" aria-hidden="true" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow text-white/60">{copy.footer.ctaEyebrow}</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{copy.footer.ctaTitle}</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/70 sm:text-base">{copy.footer.ctaBody}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={whatsappLink("Hi Swiss Technology, I'd like help choosing a device.")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp"
              >
                <WhatsAppIcon className="h-[18px] w-[18px]" />
                {copy.footer.chatWhatsapp}
              </a>
              <a href={MAPS_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost-light">
                <MapPinIcon className="h-4 w-4" />
                {copy.footer.ctaDirections}
              </a>
            </div>
          </div>
        </div>
      </div>
      )}

      <div className={`relative overflow-hidden border-t border-line bg-surface ${showCta ? "pt-16" : ""}`}>
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="container-page relative py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
          <div>
            <Image
              src="/logo-wordmark.png"
              alt="Swiss Technology"
              width={725}
              height={220}
              // Shown about 120px wide; without this the browser picks a 1920px-wide copy.
              sizes="120px"
              className="h-9 w-auto"
            />
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-faint">
              {copy.footer.certified}
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">{copy.footer.description}</p>
            <Link
              href={otherLanguagePath(pathname, copy.locale)}
              className="mt-5 inline-flex min-h-10 w-fit items-center rounded-full border border-line bg-white px-4 text-xs font-semibold text-ink-soft transition hover:border-brand hover:text-brand"
              hrefLang={copy.locale === "ar" ? "en" : "ar"}
            >
              {copy.otherLanguageName}
            </Link>
          </div>

          <div>
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-ink rtl:tracking-normal"><span className="h-3 w-0.5 rounded-full bg-brand" aria-hidden="true" />{copy.footer.shop}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              {categories.slice(0, 5).map((c) => (
                <li key={c.key}>
                  <Link href={`${base}/shop?category=${c.key}`} className="transition hover:text-brand">
                    {categoryLabel(c.key)}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={`${base}/shop`} className="transition hover:text-brand">
                  {copy.footer.allListings}
                </Link>
              </li>
              <li>
                <Link href={`${base}/bulk-orders`} className="transition hover:text-brand">
                  {copy.bulk.navLabel}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-ink rtl:tracking-normal"><span className="h-3 w-0.5 rounded-full bg-brand" aria-hidden="true" />{copy.footer.company}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li>
                <Link href={`${base}/about`} className="transition hover:text-brand">
                  {copy.footer.aboutUs}
                </Link>
              </li>
              <li>
                <Link href={`${base}/contact`} className="transition hover:text-brand">
                  {copy.footer.contact}
                </Link>
              </li>
              <li>
                <Link href={`${base}/track`} className="transition hover:text-brand">
                  {copy.nav.track}
                </Link>
              </li>
              <li>
                <Link href={`${base}/faq`} className="transition hover:text-brand">
                  {copy.footer.faq}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-ink rtl:tracking-normal"><span className="h-3 w-0.5 rounded-full bg-brand" aria-hidden="true" />{copy.footer.getInTouch}</h3>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              <li>
                <a
                  href={whatsappLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2.5 transition hover:text-brand"
                >
                  <WhatsAppIcon className="mt-0.5 h-4 w-4 shrink-0 text-wa-deep" />
                  <span>
                    WhatsApp
                    <br />
                    <span className="font-medium text-ink">{SITE.phone}</span>
                  </span>
                </a>
              </li>
              <li>
                <a href={`tel:${SITE.phoneHref}`} className="flex items-start gap-2.5 transition hover:text-brand">
                  <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  {SITE.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${SITE.email}`} className="flex items-start gap-2.5 transition hover:text-brand">
                  <MailIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  {SITE.email}
                </a>
              </li>
              <li>
                <a
                  href={MAPS_PLACE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2.5 transition hover:text-brand"
                >
                  <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {SITE.street}
                    <br />
                    {SITE.city}, {SITE.country}
                  </span>
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <ClockIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {copy.home.hoursDays[0]}: <span dir="ltr">{SITE.hours[0].time}</span>
                  <br />
                  {copy.home.hoursDays[1]}: <span dir="ltr">{SITE.hours[1].time}</span>
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-5 text-xs text-muted sm:flex-row">
          <p>
            © {year} {SITE.name}. {copy.footer.allRights}
            <span className="ml-2 hidden text-faint sm:inline">{copy.footer.everyDevice}</span>
          </p>
          <div className="flex items-center gap-5">
            <Link href={`${base}/privacy`} className="transition hover:text-brand">
              {copy.footer.privacy}
            </Link>
            <Link href={`${base}/terms`} className="transition hover:text-brand">
              {copy.footer.terms}
            </Link>
          </div>
        </div>
      </div>
      </div>
    </footer>
  );
}
