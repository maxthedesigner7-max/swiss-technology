import type { Metadata } from "next";
import { ShieldCheckIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
import { SITE } from "@/lib/site";
import { alternatesFor } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Swiss Technology collects when you order, reserve or contact us — and what we do with it.",
  alternates: alternatesFor("/privacy", "en"),
};

// Change this date whenever the policy text changes.
const LAST_UPDATED = "10 November 2026";

export default function PrivacyPage() {
  return (
    <>
      <PageHero compact eyebrow={`Last updated ${LAST_UPDATED}`} icon={ShieldCheckIcon} title="Privacy" accent="policy" />
      <div className="container-page max-w-3xl py-12 sm:py-16">
      <div data-reveal className="card space-y-6 p-6 text-sm leading-relaxed text-ink-soft sm:p-10">
        <p>
          {SITE.name} collects only the information we need to sell you a device, hold one for you or answer
          your questions. This policy explains what we keep, why, and for how long.
        </p>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />What we collect</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted">
            <li>
              <strong className="font-medium text-ink-soft">Contact details</strong> — your name, phone number and
              email address, and your address only if we deliver to you.
            </li>
            <li>
              <strong className="font-medium text-ink-soft">Orders and reservations</strong> — the devices, prices,
              payment and collection status, and the tax invoice for each purchase.
            </li>
            <li>
              <strong className="font-medium text-ink-soft">Device serial / IMEI numbers</strong> — for devices we
              sell to you, so we can honour the warranty and check a device isn&apos;t reported lost or stolen.
            </li>
            <li>
              <strong className="font-medium text-ink-soft">Messages</strong> — what you send through our contact
              or reservation forms or on WhatsApp, and notes our staff make about your order (for example
              that we called you).
            </li>
            <li>
              <strong className="font-medium text-ink-soft">Technical data</strong> — your IP address, kept for a
              short time to stop abuse of our forms, and standard server logs.
            </li>
          </ul>
          <p className="mt-3 text-muted">
            We also count how often each product page is viewed. Those counts aren&apos;t linked to you.
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />How we use it</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted">
            <li>To confirm and prepare your order or reservation and let you know when it&apos;s ready.</li>
            <li>To issue tax invoices and keep the sales records the law requires.</li>
            <li>To handle warranty claims, returns and refunds.</li>
            <li>To answer your questions, and to keep the website and our records secure.</li>
          </ul>
          <p className="mt-3 text-muted">
            We don&apos;t send marketing messages unless you ask us to.
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Cookies and your browser</h2>
          <p className="mt-3 text-muted">
            Your cart and wishlist are saved in your own browser, not on our servers, and are cleared when you
            empty them or clear your browser storage. We don&apos;t use analytics, advertising or tracking cookies.
            The only cookie this site sets is the sign-in cookie for our own staff.
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Who we share it with</h2>
          <p className="mt-3 text-muted">
            We never sell, rent or trade your personal information. It is shared only with:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted">
            <li>the company that hosts our website and database, which stores it on our behalf;</li>
            <li>WhatsApp (Meta), for conversations you choose to have with us there;</li>
            <li>authorities such as the police or the Federal Tax Authority, when the law requires it.</li>
          </ul>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />How long we keep it</h2>
          <p className="mt-3 text-muted">
            Orders, invoices and other sales records are kept for at least five years, as UAE VAT rules require.
            Enquiries that didn&apos;t lead to a sale are deleted once we no longer need them to help you.
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Your rights</h2>
          <p className="mt-3 text-muted">
            You can ask for a copy of the information we hold about you, ask us to correct it, or ask us to delete
            it — except records we&apos;re legally required to keep. Contact us on WhatsApp, by email or in store,
            and we&apos;ll respond as soon as we can.
          </p>
        </section>

        <section>
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />Changes to this policy</h2>
          <p className="mt-3 text-muted">
            If we change this policy we&apos;ll update it here and change the date at the top.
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
