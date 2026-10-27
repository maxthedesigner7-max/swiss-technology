"use client";

import Image from "@/components/image";
import Link from "next/link";
import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { CATEGORIES, SITE, whatsappLink } from "@/lib/site";
import { useCopy } from "@/i18n/provider";

export function SiteFooter() {
  const year = new Date().getFullYear();
  const copy = useCopy();
  const base = copy.base;

  return (
    <footer className="mt-20 border-t border-line bg-surface">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
          <div>
            <Image
              src="/logo-wordmark.png"
              alt="Swiss Technology"
              width={725}
              height={220}
              className="h-9 w-auto"
            />
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-faint">
              {copy.footer.certified}
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">{copy.footer.description}</p>
            <a
              href={whatsappLink("Hi Swiss Technology, I'd like to ask about a device.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp mt-5"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              {copy.footer.chatWhatsapp}
            </a>
            <Link
              href={copy.locale === "ar" ? "/" : "/ar"}
              className="mt-3 block w-fit text-xs font-semibold text-ink-soft transition hover:text-brand"
              hrefLang={copy.locale === "ar" ? "en" : "ar"}
            >
              {copy.otherLanguageName}
            </Link>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-ink">{copy.footer.shop}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              {CATEGORIES.slice(0, 4).map((c) => (
                <li key={c.key}>
                  <Link href={`${base}/shop?category=${c.key}`} className="transition hover:text-brand">
                    {copy.categories[c.key as keyof typeof copy.categories] ?? c.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={`${base}/shop`} className="transition hover:text-brand">
                  {copy.footer.allListings}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-ink">{copy.footer.company}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li>
                <Link href={`${base}/about`} className="transition hover:text-brand">
                  {copy.footer.aboutUs}
                </Link>
              </li>
              <li>
                <Link href={`${base}/sell`} className="transition hover:text-brand">
                  {copy.footer.sellYourDevice}
                </Link>
              </li>
              <li>
                <Link href={`${base}/contact`} className="transition hover:text-brand">
                  {copy.footer.contact}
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
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-ink">{copy.footer.getInTouch}</h3>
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
              <li className="flex items-start gap-2.5">
                <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {SITE.street}
                  <br />
                  {SITE.city}, {SITE.country}
                </span>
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
    </footer>
  );
}
