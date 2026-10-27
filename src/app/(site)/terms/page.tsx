import type { Metadata } from "next";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
  return (
    <div className="container-page max-w-3xl py-12 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Terms of service</h1>
      <p className="mt-2 text-xs text-faint">Last updated {new Date().getFullYear()}</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink-soft">
        <p>
          These terms cover purchases, reservations and buy-backs from {SITE.name}. By buying from us or
          reserving a device you agree to them.
        </p>

        <section>
          <h2 className="text-base font-semibold text-ink">Condition and grading</h2>
          <p className="mt-3 text-muted">
            All devices are pre-owned. Condition grades describe cosmetic wear only; every listed device is
            fully functional. Battery health figures are read at the time of listing and may drift slightly
            with normal use.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Reservations</h2>
          <p className="mt-3 text-muted">
            A reservation holds a device for 24 hours. A reservation is not a completed sale — we will
            confirm the details with you by phone or WhatsApp. Reservations that are not confirmed within the
            hold period are released back to the catalogue.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Warranty</h2>
          <p className="mt-3 text-muted">
            Certified devices include a 7-day warranty from the date of collection or delivery. The warranty
            covers functional faults that were not described in the listing. It does not cover accidental
            damage, liquid damage, or tampering after purchase.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Returns</h2>
          <p className="mt-3 text-muted">
            If a device develops a covered fault within the warranty period, bring it back and we will repair
            or replace it, or refund you if neither is possible. Devices must be returned in the condition
            they were sold in.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Trade-ins and buy-backs</h2>
          <p className="mt-3 text-muted">
            Quotes are indicative until we physically inspect the device. You confirm that any device you
            sell to us is your own property and is not reported lost or stolen. We may require proof of
            identity for buy-backs.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Pricing</h2>
          <p className="mt-3 text-muted">
            Prices are in UAE dirhams and may change without notice. Instalment plans through third-party
            providers are subject to their own approval and terms.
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
