import type { Metadata } from "next";
import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { InquiryForm } from "@/components/inquiry-form";
import { SITE, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "اتصل بنا",
  description: "تواصل معنا عبر واتساب أو الهاتف أو البريد الإلكتروني.",
};

export default function ArabicContactPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-12 sm:py-16">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">تواصل معنا</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
            أسئلة حول جهاز، توفر المخزون، أو أي شيء آخر — واتساب هو أسرع طريقة للتواصل معنا. يمكنك
            أيضًا الاتصال أو المراسلة عبر البريد الإلكتروني أو إرسال استفسار أدناه.
          </p>
        </div>
      </section>

      <section className="container-page grid gap-6 py-12 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-4">
          <a
            href={whatsappLink("مرحبًا Swiss Technology، لدي سؤال.")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp w-full justify-center"
          >
            <WhatsAppIcon className="h-[18px] w-[18px]" />
            واتساب
          </a>

          <div className="card space-y-4 p-5">
            <div className="flex items-start gap-3">
              <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-faint">الهاتف</p>
                <p className="text-sm font-medium text-ink">{SITE.phone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MailIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-faint">
                  البريد الإلكتروني
                </p>
                <p className="text-sm font-medium text-ink">{SITE.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-faint">زورنا</p>
                <p className="text-sm font-medium text-ink">
                  {SITE.street}
                  <br />
                  {SITE.city}, {SITE.country}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-faint">ساعات العمل</p>
                {SITE.hours.map((slot) => (
                  <p key={slot.days} className="text-sm font-medium text-ink">
                    {slot.days}: {slot.time}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-ink">إرسال استفسار</h2>
          <p className="mt-1 text-sm text-muted">املأ النموذج وسنتواصل معك في أقرب وقت ممكن.</p>
          <div className="mt-4">
            <InquiryForm />
          </div>
        </div>
      </section>
    </>
  );
}
