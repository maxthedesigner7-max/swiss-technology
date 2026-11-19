import type { Metadata } from "next";
import { ShieldCheckIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
import { returnsTermsText } from "@/lib/returns";
import { alternatesFor } from "@/lib/seo";
import { getStoreSettings } from "@/lib/settings";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms for buying and reserving devices with Swiss Technology.",
  alternates: alternatesFor("/terms", "en"),
};

// Change this date whenever the terms change.
const LAST_UPDATED = "19 November 2026";

export default async function TermsPage() {
  // The return window is the one set in Admin → Settings, the same number My account and the FAQ use.
  const settings = await getStoreSettings();
  const returnWindow = returnsTermsText(settings.returnWindowDays, "en");

  return (
    <>
      <PageHero compact eyebrow={`Last updated ${LAST_UPDATED}`} icon={ShieldCheckIcon} title="Terms of" accent="service" />
      <div className="container-page max-w-3xl py-12 sm:py-16">
      <div data-reveal className="card space-y-6 p-6 text-sm leading-relaxed text-ink-soft sm:p-10">
        <p>
          These terms cover orders and reservations with {SITE.name}, {SITE.street}, {SITE.city},{" "}
          {SITE.country}. By ordering or reserving a device you agree to them.
          Nothing in these terms limits your rights under UAE consumer protection law.
        </p>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Devices and grading</h2>
          <p className="mt-3 text-muted">
            All devices are pre-owned. Condition grades are our own assessment of cosmetic wear, not a
            manufacturer certification; every listed device is fully functional. Battery health figures are read
            when the device is listed and may drift slightly with normal use.
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Prices</h2>
          <p className="mt-3 text-muted">
            Prices are in UAE dirhams and include VAT. Listed prices may change without notice, but the price on
            your order once we&apos;ve confirmed it is the price you pay.
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Online orders</h2>
          <p className="mt-3 text-muted">
            Placing an order on this website is a request to buy. We&apos;ll confirm it with you by phone or
            WhatsApp and tell you when it&apos;s ready. Unless we&apos;ve agreed delivery with you, orders are
            collected from our store and paid for there using the methods shown at checkout. If a device is no
            longer available or a listing contains an obvious error, we may cancel the order — you won&apos;t be
            charged.
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Reservations</h2>
          <p className="mt-3 text-muted">
            A reservation holds a device for 24 hours. A reservation is not a completed sale — we will confirm the
            details with you by phone or WhatsApp. Reservations that are not confirmed within the hold period are
            released back to the catalogue.
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Warranty</h2>
          <p className="mt-3 text-muted">
            Certified devices include a hardware and software warranty of up to 6 months from the date you collect
            the device (or receive it, if we deliver). How long the cover lasts depends on the device; we confirm
            the period for your device before you buy. The warranty covers faults that were not described in the
            listing. It does not cover accidental damage, liquid damage, or
            tampering after purchase.
          </p>
        </section>

        <section id="returns" className="scroll-mt-28">
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Returns</h2>
          {returnWindow && <p className="mt-3 text-muted">{returnWindow}</p>}
          <p className="mt-3 text-muted">
            If a device develops a covered fault within the warranty period, bring it back with your invoice and we
            will repair or replace it, or refund you if neither is possible. Devices must be returned in the
            condition they were sold in.
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Liability</h2>
          <p className="mt-3 text-muted">
            We take reasonable care to describe every device accurately. We are not responsible for indirect or
            consequential losses arising from your use of this website.
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Changes and governing law</h2>
          <p className="mt-3 text-muted">
            We may update these terms; the version shown here when you place an order applies to it. These terms
            are governed by the laws of the United Arab Emirates as applied in the Emirate of {SITE.city}.
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Contact</h2>
          <p className="mt-3 text-muted">
            {SITE.name}
            <br />
            {SITE.street}, {SITE.city}, {SITE.country}
            <br />
            {SITE.email} · {SITE.phone}
          </p>
        </section>
      </div>
      </div>
    </>
  );
}
