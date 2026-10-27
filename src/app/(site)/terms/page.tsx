import type { Metadata } from "next";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms for buying, reserving and selling devices with Swiss Technology.",
};

// Change this date whenever the terms change.
const LAST_UPDATED = "28 October 2026";

export default function TermsPage() {
  return (
    <div className="container-page max-w-3xl py-12 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Terms of service</h1>
      <p className="mt-2 text-xs text-faint">Last updated {LAST_UPDATED}</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink-soft">
        <p>
          These terms cover orders, reservations, trade-ins and buy-backs with {SITE.name}, {SITE.street},{" "}
          {SITE.city}, {SITE.country}. By ordering, reserving or selling a device to us you agree to them.
          Nothing in these terms limits your rights under UAE consumer protection law.
        </p>

        <section>
          <h2 className="text-base font-semibold text-ink">Devices and grading</h2>
          <p className="mt-3 text-muted">
            All devices are pre-owned. Condition grades are our own assessment of cosmetic wear, not a
            manufacturer certification; every listed device is fully functional. Battery health figures are read
            when the device is listed and may drift slightly with normal use.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Prices</h2>
          <p className="mt-3 text-muted">
            Prices are in UAE dirhams and include VAT. Listed prices may change without notice, but the price on
            your order once we&apos;ve confirmed it is the price you pay. Instalment plans offered through third
            parties are subject to the provider&apos;s own approval and terms.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Online orders</h2>
          <p className="mt-3 text-muted">
            Placing an order on this website is a request to buy. We&apos;ll confirm it with you by phone or
            WhatsApp and tell you when it&apos;s ready. Unless we&apos;ve agreed delivery with you, orders are
            collected from our store and paid for there using the methods shown at checkout. If a device is no
            longer available or a listing contains an obvious error, we may cancel the order — you won&apos;t be
            charged.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Reservations</h2>
          <p className="mt-3 text-muted">
            A reservation holds a device for 24 hours. A reservation is not a completed sale — we will confirm the
            details with you by phone or WhatsApp. Reservations that are not confirmed within the hold period are
            released back to the catalogue.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Warranty</h2>
          <p className="mt-3 text-muted">
            Certified devices include a 7-day warranty from the date you collect the device (or receive it, if we
            deliver). The warranty covers functional faults that were not described in the listing. It does not
            cover accidental damage, liquid damage, or tampering after purchase.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Returns</h2>
          <p className="mt-3 text-muted">
            If a device develops a covered fault within the warranty period, bring it back with your invoice and we
            will repair or replace it, or refund you if neither is possible. Devices must be returned in the
            condition they were sold in.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Trade-ins and buy-backs</h2>
          <p className="mt-3 text-muted">
            Sending a trade-in request doesn&apos;t commit either of us. Quotes are indicative until we physically
            inspect the device. You confirm that any device you sell to us is your own property and is not reported
            lost or stolen. We may ask for proof of identity and record the device&apos;s serial / IMEI number.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Liability</h2>
          <p className="mt-3 text-muted">
            We take reasonable care to describe every device accurately. We are not responsible for indirect or
            consequential losses arising from your use of this website.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Changes and governing law</h2>
          <p className="mt-3 text-muted">
            We may update these terms; the version shown here when you place an order applies to it. These terms
            are governed by the laws of the United Arab Emirates as applied in the Emirate of {SITE.city}.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Contact</h2>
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
  );
}
