import type { Metadata } from "next";
import Link from "next/link";
import { MessageIcon, WhatsAppIcon } from "@/components/icons";
import { GlowBackdrop, PageHero } from "@/components/premium";
import { formatAED } from "@/lib/format";
import { returnsFaqAnswer } from "@/lib/returns";
import { getStoreSettings } from "@/lib/settings";
import { MAPS_PLACE_URL, SITE, whatsappLink } from "@/lib/site";
import { alternatesFor } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "Answers about condition grades, warranty, returns, delivery and payment.",
  alternates: alternatesFor("/faq", "en"),
};

const RETURNS_Q = "Can I return a device?";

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
        a: "Every certified device includes a hardware and software warranty of up to 6 months, covering faults that were not described in the listing. How long the cover lasts depends on the device — we confirm yours before you buy.",
      },
      {
        q: RETURNS_Q,
        // The answer is filled in from the return window in Admin → Settings (see returnsFaqAnswer).
        a: "",
      },
    ],
  },
  {
    section: "Payment & collection",
    items: [
      {
        q: "How do I pay?",
        a: "Cash or card at our store, or bank transfer. Orders we deliver can also be paid in cash on delivery.",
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
];

/** The delivery answer, with the fee and free-delivery amount from Admin → Settings. */
function deliveryAnswer({ deliveryFee, freeDeliveryOver }: { deliveryFee: number; freeDeliveryOver: number }): string {
  const days = SITE.deliveryDays;
  if (deliveryFee <= 0) {
    return `Pickup from our Sharjah store is free, and so is delivery across the UAE, which takes up to ${days} days.`;
  }
  const free = freeDeliveryOver > 0 ? `, free on orders of ${formatAED(freeDeliveryOver)} or more` : "";
  return `Pickup from our Sharjah store is free. Delivery across the UAE takes up to ${days} days and costs ${formatAED(deliveryFee)}${free}.`;
}

// Answers that change while home delivery is switched off in Admin → Settings.
const PICKUP_ONLY_ANSWERS: Record<string, string> = {
  "Do you deliver?":
    "Not at the moment — orders are collected from our Sharjah store, free of charge. We'll message you on WhatsApp when your device is ready.",
};

export default async function FaqPage() {
  const settings = await getStoreSettings();
  const faqs = FAQS.map((group) => ({
    ...group,
    items: group.items.map((item) => {
      if (!settings.deliveryEnabled && PICKUP_ONLY_ANSWERS[item.q]) return { ...item, a: PICKUP_ONLY_ANSWERS[item.q] };
      if (item.q === "Do you deliver?") return { ...item, a: deliveryAnswer(settings) };
      if (item.q === RETURNS_Q) return { ...item, a: returnsFaqAnswer(settings.returnWindowDays, "en") };
      return item;
    }),
  }));

  return (
    <>
      <PageHero
        eyebrow="Help centre"
        icon={MessageIcon}
        title="Frequently asked"
        accent="questions"
        subtitle="Everything you need to know about grades, warranty, payment and collection. Still unsure? Ask us on WhatsApp."
      />

      <div className="container-page grid grid-cols-1 gap-10 py-12 lg:grid-cols-[1fr_300px] lg:gap-16">
        <div className="space-y-10">
          {faqs.map((group) => (
            <section key={group.section} data-reveal>
              <h2 className="eyebrow flex items-center gap-2">
                <span className="h-3.5 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />
                {group.section}
              </h2>
              <div className="card mt-4 divide-y divide-line overflow-hidden">
                {group.items.map((item) => (
                  <details
                    key={item.q}
                    className="group px-5 py-4 transition-colors hover:bg-surface/60 open:bg-surface/50 [&_summary::-webkit-details-marker]:hidden"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink transition group-open:text-brand">
                      {item.q}
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line bg-white text-muted transition duration-300 group-open:rotate-45 group-open:border-brand group-open:bg-brand group-open:text-white">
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
          <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-white shadow-[0_24px_60px_-36px_rgba(17,18,20,0.8)]">
            <GlowBackdrop dark />
            <div className="shine" aria-hidden="true" />
            <div className="relative">
            <h2 className="text-lg font-semibold">Still have a question?</h2>
            <p className="mt-1.5 text-sm text-white/70">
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
            <Link href="/contact" className="btn btn-ghost-light mt-2 w-full">
              Send an inquiry
            </Link>
            <a
              href={MAPS_PLACE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 block text-xs text-white/50 transition hover:text-white"
            >
              {SITE.street}
              <br />
              {SITE.city}, {SITE.country}
            </a>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
