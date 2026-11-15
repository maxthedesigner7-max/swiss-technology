import type { ComponentType } from "react";
import Link from "next/link";
import { ArrowRightIcon, ClockIcon, MailIcon, MessageIcon, PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { InquiryForm } from "@/components/inquiry-form";
import { delay, IconTile, PageHero, SectionHeading, stagger } from "@/components/premium";
import { StoreMapSection } from "@/components/store-map";
import { dictionaries, type Locale } from "@/i18n/copy";
import { SITE, whatsappLink } from "@/lib/site";

/** The Contact page, shared by the English and Arabic storefronts. */

const TEXT = {
  en: {
    eyebrow: "Real people, quick replies",
    title: "Get in",
    accent: "touch",
    subtitle:
      "The fastest way to reach us is WhatsApp. For anything else, send an inquiry and we'll reply as soon as we can.",
    whatsappMessage: "Hi Swiss Technology, I have a question.",
    whatsapp: { title: "WhatsApp", note: "Fastest replies — usually under 15 minutes" },
    call: { title: "Call us", note: "During opening hours" },
    email: { title: "Email", note: "For orders, invoices and anything else" },
    channels: "Talk to us",
    channelsTitle: "Pick whatever suits you",
    formEyebrow: "Send an inquiry",
    formTitle: "Ask us anything",
    formSubtitle: "Fill in the form and we'll get back to you as soon as we can.",
    art: {
      question: "Hi! Is the iPhone 13 still available?",
      answer: "Yes, it is 👋 Want us to hold it for you?",
      replies: "Replies in ~15 min",
    },
  },
  ar: {
    eyebrow: "أشخاص حقيقيون، ردود سريعة",
    title: "تواصل",
    accent: "معنا",
    subtitle:
      "أسئلة حول جهاز، توفر المخزون، أو أي شيء آخر — واتساب هو أسرع طريقة للتواصل معنا. يمكنك أيضًا الاتصال أو المراسلة عبر البريد الإلكتروني أو إرسال استفسار أدناه.",
    whatsappMessage: "مرحبًا Swiss Technology، لدي سؤال.",
    whatsapp: { title: "واتساب", note: "أسرع ردود — عادة خلال أقل من 15 دقيقة" },
    call: { title: "اتصل بنا", note: "خلال ساعات العمل" },
    email: { title: "البريد الإلكتروني", note: "للطلبات والفواتير وأي استفسار آخر" },
    channels: "تحدث إلينا",
    channelsTitle: "اختر الطريقة التي تناسبك",
    formEyebrow: "إرسال استفسار",
    formTitle: "اسألنا أي شيء",
    formSubtitle: "املأ النموذج وسنتواصل معك في أقرب وقت ممكن.",
    art: {
      question: "مرحبًا! هل ما زال iPhone 13 متوفرًا؟",
      answer: "نعم، متوفر 👋 هل تريد أن نحجزه لك؟",
      replies: "نرد خلال ~15 دقيقة",
    },
  },
} as const;

/** The header picture: a short WhatsApp exchange with the store. */
function ChatArt({ t }: { t: (typeof TEXT)[Locale]["art"] }) {
  return (
    <div className="relative mx-auto h-[300px] w-full max-w-[420px]" aria-hidden="true">
      {/* The turning ring: a true circle, clipped to the picture, so its
          spinning box never pokes past a phone screen's edge. */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 aspect-square w-[min(100%_-_2rem,268px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-brand/25 motion-safe:animate-[spin_60s_linear_infinite]" />
      </div>
      <div className="absolute inset-16 rounded-full bg-wa/15 blur-2xl" />

      <div className="animate-float absolute inset-x-4 top-6 rounded-3xl bg-white p-4 shadow-2xl shadow-ink/15 ring-1 ring-line sm:inset-x-8">
        <div className="flex items-center gap-2.5 border-b border-line pb-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#ff3b2f] to-brand-dark text-sm font-bold text-white">
            S
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-ink">{SITE.name}</span>
            <span className="flex items-center gap-1 text-[11px] text-wa-deep">
              <WhatsAppIcon className="h-3 w-3" />
              WhatsApp
            </span>
          </span>
        </div>
        <div className="space-y-2.5 pt-3 text-[13px] leading-snug">
          <p className="animate-rise me-10 w-fit rounded-2xl rounded-ss-sm bg-surface px-3 py-2 text-ink-soft" style={delay(500)}>
            {t.question}
          </p>
          <p className="animate-rise ms-auto w-fit max-w-[85%] rounded-2xl rounded-se-sm bg-wa/20 px-3 py-2 text-ink" style={delay(1100)}>
            {t.answer}
          </p>
          <p className="animate-rise flex w-fit gap-1 rounded-2xl rounded-ss-sm bg-surface px-3 py-2.5" style={delay(1700)}>
            {[0, 200, 400].map((ms) => (
              <span key={ms} className="h-1.5 w-1.5 rounded-full bg-faint motion-safe:animate-pulse" style={{ animationDelay: `${ms}ms` }} />
            ))}
          </p>
        </div>
      </div>

      <div
        className="animate-float absolute bottom-3 end-2 flex items-center gap-2 rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-white shadow-xl shadow-ink/30"
        style={delay(900)}
      >
        <ClockIcon className="h-3.5 w-3.5 text-wa" />
        {t.replies}
      </div>
    </div>
  );
}

export function ContactView({ locale }: { locale: Locale }) {
  const t = TEXT[locale];
  const channels: {
    href: string;
    external?: boolean;
    icon: ComponentType<{ className?: string }>;
    title: string;
    value: string;
    note: string;
    whatsapp?: boolean;
  }[] = [
    { href: whatsappLink(t.whatsappMessage), external: true, icon: WhatsAppIcon, title: t.whatsapp.title, value: SITE.phone, note: t.whatsapp.note, whatsapp: true },
    { href: `tel:${SITE.phoneHref}`, icon: PhoneIcon, title: t.call.title, value: SITE.phone, note: t.call.note },
    { href: `mailto:${SITE.email}`, icon: MailIcon, title: t.email.title, value: SITE.email, note: t.email.note },
  ];

  return (
    <>
      <PageHero
        eyebrow={t.eyebrow}
        icon={MessageIcon}
        title={t.title}
        accent={t.accent}
        subtitle={t.subtitle}
        aside={<ChatArt t={t.art} />}
      >
        <a href={whatsappLink(t.whatsappMessage)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
          <WhatsAppIcon className="h-[18px] w-[18px]" />
          {t.whatsapp.title}
        </a>
      </PageHero>

      <div className="container-page grid grid-cols-1 gap-10 py-12 sm:py-16 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <SectionHeading eyebrow={t.channels} title={t.channelsTitle} />
          <div className="mt-7 space-y-3">
            {channels.map((channel, index) => (
              <a
                key={channel.title}
                href={channel.href}
                {...(channel.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                data-reveal
                style={stagger(index)}
                className={`card group flex items-center gap-4 p-5 transition duration-300 hover:-translate-y-0.5 ${
                  channel.whatsapp ? "hover:border-wa" : "hover:border-brand/30"
                }`}
              >
                {channel.whatsapp ? (
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-wa/15 text-wa-deep transition duration-300 group-hover:scale-110 group-hover:bg-wa group-hover:text-white">
                    <channel.icon className="h-5 w-5" />
                  </span>
                ) : (
                  <IconTile icon={channel.icon} />
                )}
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{channel.title}</span>
                  <span className="block truncate text-sm text-muted" dir="ltr">
                    {channel.value}
                  </span>
                  <span className="mt-0.5 block text-xs text-faint">{channel.note}</span>
                </span>
              </a>
            ))}
          </div>
        </div>

        <div>
          <SectionHeading eyebrow={t.formEyebrow} title={t.formTitle} subtitle={t.formSubtitle} />
          <div data-reveal className="mt-7">
            <InquiryForm />
          </div>
          <Link
            href={`${dictionaries[locale].base}/bulk-orders`}
            className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm transition hover:border-brand"
          >
            <span className="font-semibold text-ink">{dictionaries[locale].bulk.productCta}</span>
            <ArrowRightIcon className="h-4 w-4 shrink-0 text-brand rtl:rotate-180" />
          </Link>
        </div>
      </div>

      <StoreMapSection locale={locale} />
    </>
  );
}
