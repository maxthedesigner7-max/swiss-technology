import type { Metadata } from "next";
import { CheckIcon, ClockIcon, MapPinIcon, TagIcon, WhatsAppIcon } from "@/components/icons";
import { TradeInForm } from "@/components/trade-in-form";
import { SITE, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sell your device",
  description:
    "Get a fair quote for your used iPhone, iPad, laptop or other device. Quick, honest and hassle-free.",
};

const STEPS = [
  { title: "Tell us the device", body: "Share the model, storage and rough condition." },
  { title: "Get a fair quote", body: "We price against real market values, not lowball offers." },
  { title: "Hand it over", body: "Drop by the store or arrange a pickup in Sharjah and nearby." },
  { title: "Get paid", body: "Same-day payment once the device is checked." },
];

export default function SellPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-12 sm:py-16">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-muted">
            <TagIcon className="h-3.5 w-3.5 text-brand" />
            Trade-in &amp; buy-back
          </p>
          <h1 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Turn your old device into cash — working or not.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            We buy iPhones, Android phones, iPads and laptops across the UAE. Send us the details and
            we&apos;ll come back with a fair quote, usually within a couple of hours.
          </p>
        </div>
      </section>

      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink">How it works</h2>
          <ol className="mt-6 space-y-5">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand/10 text-sm font-bold text-brand">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{step.title}</p>
                  <p className="mt-0.5 text-sm text-muted">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-8 rounded-2xl border border-line bg-white p-5">
            <h3 className="text-sm font-semibold text-ink">What we accept</h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {["iPhones & iPads", "Android phones", "MacBooks & laptops", "Smartwatches", "Tablets", "Accessories"].map(
                (item) => (
                  <li key={item} className="flex items-center gap-2 text-sm text-ink-soft">
                    <CheckIcon className="h-4 w-4 text-emerald-600" />
                    {item}
                  </li>
                ),
              )}
            </ul>
          </div>

          <div className="mt-6 space-y-3 rounded-2xl border border-line bg-white p-5 text-sm">
            <p className="flex items-start gap-2.5 text-ink-soft">
              <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              {SITE.street}, {SITE.city}, {SITE.country}
            </p>
            <p className="flex items-start gap-2.5 text-ink-soft">
              <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              {SITE.hours[0].days}: {SITE.hours[0].time} · {SITE.hours[1].days}: {SITE.hours[1].time}
            </p>
            <a
              href={whatsappLink("Hi Swiss Technology, I'd like a quote for my device.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp mt-1 w-full"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              Send photos on WhatsApp instead
            </a>
          </div>
        </div>

        <TradeInForm />
      </div>
    </>
  );
}
