import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ArrowRightIcon, SearchIcon } from "@/components/icons";
import { getInStockUnits } from "@/lib/queries";
import { whatsappLink } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function NotFound() {
  const inStock = await getInStockUnits();

  return (
    <>
      <SiteHeader inStock={inStock} />
      <main className="flex-1">
        <div className="container-page py-20 sm:py-28">
          <div className="mx-auto max-w-xl text-center">
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-brand">404</p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-ink sm:text-5xl">
              This page has moved on
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted">
              The page you were looking for isn&apos;t here. It may have sold, been renamed, or the link
              might be mistyped.
            </p>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/shop" className="btn btn-primary">
                <SearchIcon className="h-4 w-4" />
                Browse the shop
              </Link>
              <Link href="/" className="btn btn-outline">
                Back to home
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>

            <p className="mt-8 text-sm text-muted">
              Need a hand?{" "}
              <a
                href={whatsappLink("Hi Swiss Technology, I need help finding a device.")}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand hover:underline"
              >
                Chat with us on WhatsApp
              </a>
              .
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
