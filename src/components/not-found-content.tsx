import Link from "next/link";
import { ArrowRightIcon, SearchIcon } from "@/components/icons";
import { delay, GlowBackdrop } from "@/components/premium";
import { dictionaries, type Copy } from "@/i18n/copy";
import { whatsappLink } from "@/lib/site";

/**
 * The 404 message and the ways onward, without a header or footer. The
 * storefront's not-found pages place it inside the shop's own frame; the
 * root not-found adds the frame itself for addresses that match no page.
 */
export function NotFoundContent({ locale }: { locale: "en" | "ar" }) {
  const copy = dictionaries[locale] as unknown as Copy;
  return (
    <div className="relative flex-1 overflow-hidden bg-surface">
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
    </div>
  );
}
