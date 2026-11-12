import { headers } from "next/headers";
import Link from "next/link";
import { CategoriesProvider } from "@/components/categories-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ArrowRightIcon, SearchIcon } from "@/components/icons";
import { delay, GlowBackdrop } from "@/components/premium";
import { dictionaries, type Copy } from "@/i18n/copy";
import { CopyProvider } from "@/i18n/provider";
import { LOCALE_HEADER } from "@/lib/locale-header";
import { getVisibleCategories } from "@/lib/categories";
import { getAllActiveProducts } from "@/lib/queries";
import { getStoreSettings } from "@/lib/settings";
import { enabledPaymentOptions } from "@/lib/store-config";
import { buildMenu } from "@/lib/store-menu";
import { whatsappLink } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function NotFound() {
  // A missing page under /ar is answered in Arabic (the header is set by src/proxy.ts).
  const locale = (await headers()).get(LOCALE_HEADER) === "ar" ? "ar" : "en";
  const copy = dictionaries[locale] as unknown as Copy;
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
        <main className="relative flex-1 overflow-hidden bg-surface">
          <GlowBackdrop />
          <div className="container-page relative py-20 sm:py-28">
            <div className="mx-auto max-w-xl text-center">
              <p className="animate-float text-gradient-brand text-7xl font-black tracking-tight sm:text-8xl" dir="ltr">
                404
              </p>
              <h1 className="animate-rise mt-4 text-4xl font-bold tracking-tight text-ink sm:text-5xl" style={delay(100)}>
                {copy.errors.notFoundTitle}
              </h1>
              <p className="animate-rise mt-4 text-base leading-relaxed text-muted" style={delay(200)}>
                {copy.errors.notFoundBody}
              </p>

              <div className="animate-rise mt-8 flex flex-col justify-center gap-3 sm:flex-row" style={delay(300)}>
                <Link href={`${copy.base}/shop`} className="btn btn-primary">
                  <SearchIcon className="h-4 w-4" />
                  {copy.errors.browseShop}
                </Link>
                <Link href={`${copy.base}/`} className="btn btn-outline">
                  {copy.errors.home}
                  <ArrowRightIcon className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </div>

              <p className="mt-8 text-sm text-muted">
                {copy.errors.needHand}{" "}
                <a
                  href={whatsappLink("Hi Swiss Technology, I need help finding a device.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand hover:underline"
                >
                  {copy.errors.whatsapp}
                </a>
              </p>
            </div>
          </div>
        </main>
        <SiteFooter payments={payments} />
      </div>
      </CategoriesProvider>
    </CopyProvider>
  );
}
