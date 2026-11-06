import type { Metadata } from "next";
import Link from "next/link";
import { WhatsAppIcon } from "@/components/icons";
import { getStoreSettings } from "@/lib/settings";
import { SITE, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "Answers about condition grades, warranty, returns, delivery, payment and trade-ins.",
};

const FAQS: { section: string; items: { q: string; a: string }[] }[] = [
  {
    section: "Buying",
    items: [
      {
        q: "Are your devices new or used?",
        a: "Everything we sell is pre-owned and certified. Each device is inspected, graded and priced based on its real cosmetic and functional condition.",
      },
      {
        q: "What do the condition grades mean?",
        a: "Like New means it looks and works almost as if it were new. Excellent has minimal signs of use. Good shows light wear that does not affect use. Fair has visible wear but is fully functional. All devices work exactly as described.",
      },
      {
        q: "Can I see the battery health before buying?",
        a: "Yes. Battery health is listed on the product page wherever it applies, and you can message us on WhatsApp for a screenshot before you commit.",
      },
      {
        q: "Do devices come with a warranty?",
        a: "Every certified device includes a 7-day warranty covering functional faults that were not described in the listing.",
      },
    ],
  },
  {
    section: "Payment & collection",
    items: [
      {
        q: "How do I pay?",
        a: "Cash or card in store. You can also pay in four interest-free instalments with Tabby or Tamara, subject to approval.",
      },
      {
        q: "Can I reserve a device?",
        a: "Yes — use the Reserve for 24 Hours button on any product page. We'll hold the device and confirm the details with you.",
      },
      {
        q: "Do you deliver?",
        a: "Pickup from our Sharjah store is free. Delivery is available across the UAE — message us for the fee and timing for your area.",
      },
    ],
  },
  {
    section: "Selling & trade-in",
    items: [
      {
        q: "Will you buy my old device?",
        a: "Yes, working or not. Send us the model, storage and condition through the Sell Your Device page and we'll come back with a quote.",
      },
      {
        q: "How and when do I get paid?",
        a: "Payment is same-day once we've checked the device in store. Bank transfer is available for larger amounts.",
      },
      {
        q: "Can I trade in against something else?",
        a: "Absolutely. Tell us what you have and what you're after, and we'll work out the difference.",
      },
    ],
  },
];

// Answers that change while home delivery is switched off in Admin → Settings.
const PICKUP_ONLY_ANSWERS: Record<string, string> = {
  "Do you deliver?":
    "Not at the moment — orders are collected from our Sharjah store, free of charge. We'll message you on WhatsApp when your device is ready.",
};

export default async function FaqPage() {
  const { deliveryEnabled } = await getStoreSettings();
  const faqs = FAQS.map((group) => ({
    ...group,
    items: group.items.map((item) =>
      !deliveryEnabled && PICKUP_ONLY_ANSWERS[item.q] ? { ...item, a: PICKUP_ONLY_ANSWERS[item.q] } : item,
    ),
  }));

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-12 sm:py-16">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Frequently asked questions</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Everything you need to know about grades, warranty, payment and trade-ins. Still unsure? Ask us
            on WhatsApp.
          </p>
        </div>
      </section>

      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_300px] lg:gap-16">
        <div className="space-y-10">
          {faqs.map((group) => (
            <section key={group.section}>
              <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{group.section}</h2>
              <div className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                {group.items.map((item) => (
                  <details key={item.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink">
                      {item.q}
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-muted transition group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <p className="mt-3 text-sm leading-relaxed text-muted">{item.a}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        <aside className="lg:sticky lg:top-32 lg:self-start">
          <div className="card p-6">
            <h2 className="text-base font-semibold text-ink">Still have a question?</h2>
            <p className="mt-1.5 text-sm text-muted">
              Real replies from a real person, usually within 15 minutes during store hours.
            </p>
            <a
              href={whatsappLink("Hi Swiss Technology, I have a question.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp mt-4 w-full"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              Chat on WhatsApp
            </a>
            <Link href="/contact" className="btn btn-outline mt-2 w-full">
              Send an inquiry
            </Link>
            <p className="mt-4 text-xs text-faint">
              {SITE.street}
              <br />
              {SITE.city}, {SITE.country}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
