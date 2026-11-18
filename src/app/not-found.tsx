import type { Metadata } from "next";
import { headers } from "next/headers";
import { CategoriesProvider } from "@/components/categories-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { NotFoundContent } from "@/components/not-found-content";
import { dictionaries } from "@/i18n/copy";
import { CopyProvider } from "@/i18n/provider";
import { LOCALE_HEADER } from "@/lib/locale-header";
import { getVisibleCategories } from "@/lib/categories";
import { getAllActiveProducts } from "@/lib/queries";
import { getStoreSettings } from "@/lib/settings";
import { enabledPaymentOptions } from "@/lib/store-config";
import { buildMenu } from "@/lib/store-menu";

export const dynamic = "force-dynamic";

// For addresses that match no page, so it brings its own header and footer.
// A page that exists but has nothing to show (a removed listing, an order
// link with the wrong key) uses its storefront's not-found page instead,
// inside the shop's frame: (site)/not-found.tsx and (ar)/ar/not-found.tsx.

/** Its own tab title, instead of the home page's (Next.js adds noindex to every 404). */
export async function generateMetadata(): Promise<Metadata> {
  const locale = (await headers()).get(LOCALE_HEADER) === "ar" ? "ar" : "en";
  return { title: dictionaries[locale].errors.notFoundTitle };
}

export default async function NotFound() {
  // A missing page under /ar is answered in Arabic (the header is set by src/proxy.ts).
  const locale = (await headers()).get(LOCALE_HEADER) === "ar" ? "ar" : "en";
  const [products, categories, settings] = await Promise.all([
    getAllActiveProducts().catch(() => []),
    getVisibleCategories(),
    getStoreSettings(),
  ]);
  const payments = enabledPaymentOptions(settings).map((option) => option.value);

  return (
    <CopyProvider locale={locale}>
      <CategoriesProvider categories={categories}>
      <div
        className="storefront flex min-h-full flex-1 flex-col"
        {...(locale === "ar" ? { dir: "rtl", lang: "ar" } : {})}
      >
        <SiteHeader menu={buildMenu(products, categories)} />
        <main className="flex flex-1 flex-col">
          <NotFoundContent locale={locale} />
        </main>
        <SiteFooter payments={payments} />
      </div>
      </CategoriesProvider>
    </CopyProvider>
  );
}
