import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon, MapPinIcon, ShieldCheckIcon, StarIcon } from "@/components/icons";
import { getStoreSettings } from "@/lib/settings";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "About us",
  description: `${SITE.name} sells certified pre-owned devices in ${SITE.city}, ${SITE.country}.`,
};

export default async function AboutPage() {
  const { deliveryEnabled } = await getStoreSettings();
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-12 sm:py-16">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-muted">
            <MapPinIcon className="h-3.5 w-3.5 text-brand" />
            {SITE.city} · {SITE.country}
          </p>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Certified pre-owned tech, honestly graded.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            We buy, inspect and resell pre-owned phones, tablets and laptops. Every device is checked
            before it goes on the shelf, graded honestly, and priced to reflect its real condition — no
            surprises when you open the box.
          </p>
        </div>
      </section>

      <div className="container-page py-12">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div className="space-y-6 text-sm leading-relaxed text-ink-soft sm:text-base">
            <h2 className="text-xl font-bold tracking-tight text-ink">How we grade devices</h2>
            <p>
              Every device goes through the same routine: a full functional check, a battery health test,
              an inspection of the screen and chassis, and a factory reset before it is listed. Anything
              that fails the check is either repaired properly or sold as a clearly-labelled parts device.
            </p>
            <p>
              We use a simple four-step grade — Like New, Excellent, Good and Fair. The grade describes
              cosmetic wear only. If something is functioning below par, it does not make it to the
              catalogue.
            </p>

            <h2 className="pt-2 text-xl font-bold tracking-tight text-ink">Why people buy from us</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                "Honest condition grades",
                "Real battery health figures",
                "7-day warranty on every device",
                "Straight answers on WhatsApp",
                "Fair buy-back and trade-in",
                deliveryEnabled ? "Pickup in Sharjah, delivery available" : "Free pickup from our Sharjah store",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>

            <h2 className="pt-2 text-xl font-bold tracking-tight text-ink">The store</h2>
            <p>
              You&apos;ll find us at {SITE.street}, {SITE.city}. Walk in to see a device in person before
              you buy, or reserve it online and collect the same day.
            </p>
            <div className="rounded-2xl border border-line bg-surface p-5 text-sm">
              <p className="flex items-center gap-2 font-semibold text-ink">
                <ShieldCheckIcon className="h-4 w-4 text-brand" />
                Opening hours
              </p>
              <ul className="mt-2 space-y-1 text-muted">
                {SITE.hours.map((row) => (
                  <li key={row.days} className="flex justify-between gap-4">
                    <span>{row.days}</span>
                    <span className="font-medium text-ink-soft">{row.time}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-4">
            <div className="card p-6">
              <StarIcon className="h-5 w-5 text-brand" />
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                “Bought an iPhone that looked brand new for half the price. They were upfront about the
                battery health before I even asked.”
              </p>
              <p className="mt-3 text-xs font-semibold text-faint">Fatima R. — bought iPhone 14 Pro</p>
            </div>
            <div className="card p-6">
              <ShieldCheckIcon className="h-5 w-5 text-brand" />
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                “Easy WhatsApp back-and-forth, picked up the laptop same day. Exactly as described, no
                surprises.”
              </p>
              <p className="mt-3 text-xs font-semibold text-faint">James T. — bought MacBook Pro</p>
            </div>
            <Link href="/shop" className="btn btn-primary w-full">
              Browse the catalogue
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
