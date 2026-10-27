import type { Metadata } from "next";
import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { InquiryForm } from "@/components/inquiry-form";
import { SITE, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact us",
  description: `Message ${SITE.name} on WhatsApp, call us, or send an inquiry. Visit the store in ${SITE.city}.`,
};

export default function ContactPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-12 sm:py-16">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Get in touch</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            The fastest way to reach us is WhatsApp. For anything else, send an inquiry and we&apos;ll reply
            as soon as we can.
          </p>
        </div>
      </section>

      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div className="space-y-4">
          <a
            href={whatsappLink("Hi Swiss Technology, I have a question.")}
            target="_blank"
            rel="noopener noreferrer"
            className="card flex items-start gap-4 p-5 transition hover:border-wa"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-wa/15 text-wa-deep">
              <WhatsAppIcon className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-ink">WhatsApp</span>
              <span className="block text-sm text-muted">{SITE.phone}</span>
              <span className="mt-0.5 block text-xs text-faint">Fastest replies — usually under 15 minutes</span>
            </span>
          </a>

          <a href={`tel:${SITE.phoneHref}`} className="card flex items-start gap-4 p-5 transition hover:border-brand">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/8 text-brand">
              <PhoneIcon className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-ink">Call us</span>
              <span className="block text-sm text-muted">{SITE.phone}</span>
            </span>
          </a>

          <a href={`mailto:${SITE.email}`} className="card flex items-start gap-4 p-5 transition hover:border-brand">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/8 text-brand">
              <MailIcon className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-ink">Email</span>
              <span className="block text-sm text-muted">{SITE.email}</span>
            </span>
          </a>

          <div className="card flex items-start gap-4 p-5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/8 text-brand">
              <MapPinIcon className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-ink">Visit the store</span>
              <span className="block text-sm text-muted">
                {SITE.street}
                <br />
                {SITE.city}, {SITE.country}
              </span>
            </span>
          </div>

          <div className="card flex items-start gap-4 p-5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/8 text-brand">
              <ClockIcon className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-ink">Opening hours</span>
              {SITE.hours.map((row) => (
                <span key={row.days} className="block text-sm text-muted">
                  {row.days}: {row.time}
                </span>
              ))}
            </span>
          </div>
        </div>

        <InquiryForm />
      </div>
    </>
  );
}
