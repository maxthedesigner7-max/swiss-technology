import { serializeJsonLd } from "@/lib/json-ld";
import { WEEK } from "@/lib/opening-hours";
import { absoluteUrl, DEFAULT_SHARE_IMAGE, SITE_URL } from "@/lib/seo";
import { getStoreSettings } from "@/lib/settings";
import { MAPS_PLACE_URL, SITE } from "@/lib/site";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/**
 * The shop as a place, for Google's local results and Maps: name, address,
 * map pin, phone and opening hours. Contact details come from Admin →
 * Settings; the hours from src/lib/opening-hours.ts, which also drives the
 * "Open now" label.
 */
export async function StoreJsonLd({ locale }: { locale: "en" | "ar" }) {
  const settings = await getStoreSettings();

  // Days with the same hours share one entry.
  const byHours = new Map<string, string[]>();
  for (const [day, hours] of Object.entries(WEEK)) {
    const key = `${hours.open}-${hours.close}`;
    byHours.set(key, [...(byHours.get(key) ?? []), DAY_NAMES[Number(day)]]);
  }

  const data = {
    "@context": "https://schema.org",
    "@type": "ElectronicsStore",
    "@id": `${SITE_URL}/#store`,
    name: settings.storeName,
    url: absoluteUrl(locale === "ar" ? "/ar" : "/"),
    logo: absoluteUrl("/icon.png"),
    image: absoluteUrl(DEFAULT_SHARE_IMAGE.url),
    telephone: settings.phone,
    email: settings.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.street,
      addressLocality: settings.city,
      addressCountry: "AE",
    },
    geo: { "@type": "GeoCoordinates", latitude: SITE.maps.lat, longitude: SITE.maps.lng },
    hasMap: MAPS_PLACE_URL,
    openingHoursSpecification: [...byHours].map(([key, days]) => {
      const [opens, closes] = key.split("-");
      return { "@type": "OpeningHoursSpecification", dayOfWeek: days, opens, closes };
    }),
    currenciesAccepted: "AED",
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
