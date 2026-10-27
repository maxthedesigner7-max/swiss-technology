import type { Metadata } from "next";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <div className="container-page max-w-3xl py-12 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Privacy policy</h1>
      <p className="mt-2 text-xs text-faint">Last updated {new Date().getFullYear()}</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink-soft">
        <p>
          {SITE.name} collects only the information we need to answer your enquiry, hold a device for you,
          or complete a purchase. This policy explains what we do with it.
        </p>

        <section>
          <h2 className="text-base font-semibold text-ink">What we collect</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted">
            <li>Name, email address and phone number you give us in a form or on WhatsApp.</li>
            <li>Details of the device you are asking about, reserving or selling.</li>
            <li>Basic technical information such as your browser type, kept for security and diagnostics.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">How we use it</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted">
            <li>To reply to your enquiry or quotation request.</li>
            <li>To hold a reserved device and arrange pickup or delivery.</li>
            <li>To keep records of sales and buy-backs as required for accounting.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">What we never do</h2>
          <p className="mt-3 text-muted">
            We do not sell, rent or trade your personal information. We do not send marketing messages
            unless you specifically ask us to. Your details stay with us and the messaging platform you
            choose to contact us on.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Your wishlist</h2>
          <p className="mt-3 text-muted">
            The wishlist feature stores saved device slugs in your own browser. That data never leaves your
            device and is cleared when you clear your wishlist or browser storage.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">Keeping your data</h2>
          <p className="mt-3 text-muted">
            Enquiries are kept for as long as needed to help you, then removed. You can ask us to delete
            your details at any time by emailing{" "}
            <a href={`mailto:${SITE.email}`} className="font-medium text-brand hover:underline">
              {SITE.email}
            </a>
            .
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
