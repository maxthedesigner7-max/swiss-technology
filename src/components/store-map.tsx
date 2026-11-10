import {
  ClockIcon,
  ExternalLinkIcon,
  MapPinIcon,
  PhoneIcon,
} from "@/components/icons";
import { SectionHeading } from "@/components/premium";
import { dictionaries, type Copy, type Locale } from "@/i18n/copy";
import { MAPS_DIRECTIONS_URL, MAPS_PLACE_URL, mapsEmbedUrl, SITE } from "@/lib/site";

const TEXT = {
  en: {
    eyebrow: "Find us",
    title: "Visit the store",
    subtitle: "See any device in person before you buy — or reserve it online and collect the same day.",
    address: "Address",
    shop: "Shop No. A4",
    openInMaps: "Open in Google Maps",
    mapTitle: "Map: Swiss Technology at Smart Orbit Electronic Market, Industrial Area 2, Sharjah",
  },
  ar: {
    eyebrow: "موقعنا",
    title: "زر المتجر",
    subtitle: "شاهد أي جهاز على الطبيعة قبل الشراء — أو احجزه عبر الإنترنت واستلمه في اليوم نفسه.",
    address: "العنوان",
    shop: "محل رقم A4",
    openInMaps: "افتح في خرائط Google",
    mapTitle: "خريطة: Swiss Technology في سوق سمارت أوربت للإلكترونيات، المنطقة الصناعية 2، الشارقة",
  },
} as const;

/**
 * "Visit the store": address, opening hours, directions and a live Google map
 * of the shop. Shared by the About and Contact pages in both languages.
 */
export function StoreMapSection({ locale }: { locale: Locale }) {
  const t = TEXT[locale];
  const copy = dictionaries[locale] as unknown as Copy;

  return (
      <section className="container-page pb-16 sm:pb-20">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />

        <div data-reveal className="mt-8 grid grid-cols-1 overflow-hidden rounded-3xl border border-line bg-white shadow-sm lg:grid-cols-[0.85fr_1.15fr]">
          <div className="flex flex-col gap-6 p-6 sm:p-8">
            <a
              href={MAPS_PLACE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start gap-3"
            >
              <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand text-white">
                <span className="absolute inset-0 rounded-xl bg-brand motion-safe:animate-ping [animation-duration:2.4s] opacity-40" aria-hidden="true" />
                <MapPinIcon className="relative h-5 w-5" />
              </span>
              <span>
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-faint">{t.address}</span>
                <span className="mt-0.5 block text-sm font-semibold text-ink transition group-hover:text-brand" dir="ltr">
                  {SITE.street}
                </span>
                <span className="block text-sm text-muted" dir="ltr">
                  {SITE.city}, {SITE.country}
                </span>
              </span>
            </a>

            <div className="rounded-2xl bg-surface p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <ClockIcon className="h-4 w-4 text-brand" />
                {copy.home.openingHours}
              </p>
              <dl className="mt-2 divide-y divide-line text-sm">
                {SITE.hours.map((slot, index) => (
                  <div key={slot.days} className="flex items-center justify-between gap-4 py-2">
                    <dt className="text-muted">{copy.home.hoursDays[index] ?? slot.days}</dt>
                    <dd className="font-semibold text-ink" dir="ltr">
                      {slot.time}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-auto grid gap-2.5 sm:grid-cols-2">
              <a href={MAPS_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="btn btn-dark">
                <MapPinIcon className="h-4 w-4" />
                {copy.home.directions}
              </a>
              <a href={`tel:${SITE.phoneHref}`} className="btn btn-outline">
                <PhoneIcon className="h-4 w-4" />
                <span dir="ltr">{SITE.phone}</span>
              </a>
            </div>
          </div>

          <div className="flex flex-col border-t border-line lg:border-s lg:border-t-0">
            <div className="flex items-center justify-between gap-3 border-b border-line bg-surface/70 px-4 py-2.5">
              <span className="flex items-center gap-2 text-xs font-semibold text-ink">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-brand opacity-75 motion-safe:animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
                </span>
                <span dir="ltr">{t.shop}</span>
                <span className="hidden font-normal text-muted sm:inline">· Smart Orbit Electronic Market</span>
              </span>
              <a
                href={MAPS_PLACE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand transition hover:underline"
              >
                <ExternalLinkIcon className="h-3.5 w-3.5" />
                {t.openInMaps}
              </a>
            </div>
            <div className="relative min-h-[320px] flex-1 bg-surface sm:min-h-[420px]">
              <iframe
                src={mapsEmbedUrl(locale)}
                title={t.mapTitle}
                className="absolute inset-0 h-full w-full"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </section>
  );
}
