import type { Metadata } from "next";
import { MailIcon, WhatsAppIcon } from "@/components/icons";
import { SITE, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "سياسة الخصوصية",
  description: "كيف نجمع معلوماتك ونستخدمها في Swiss Technology.",
};

const SECTIONS = [
  {
    title: "المعلومات التي نجمعها",
    body: "عند إرسال استفسار حول أحد المنتجات، أو سؤال عام، أو طلب استبدال جهاز قديم، نجمع البيانات التي تقدمها: اسمك، رقم هاتفك، وبريدك الإلكتروني إن وُجد، إلى جانب رسالتك وتفاصيل الجهاز في حال الاستبدال. كما نسجل تلقائيًا مشاهدات صفحات المنتجات دون ربطها بهويتك، لمعرفة المنتجات الأكثر رواجًا. العناصر التي تضيفها إلى قائمة الأمنيات أو سجل المشاهدة تُحفظ في متصفحك فقط، وليس على خوادمنا.",
  },
  {
    title: "كيف نستخدم معلوماتك",
    body: "نستخدم بيانات التواصل الخاصة بك فقط للرد على الاستفسار أو طلب الاستبدال الذي أرسلته — عادةً عبر الهاتف أو واتساب أو البريد الإلكتروني. لا نستخدم معلوماتك لأي تسويق لم تطلبه، ولا نبيعها أو نؤجرها لأطراف ثالثة.",
  },
  {
    title: "ملفات تعريف الارتباط (Cookies)",
    body: "يستخدم هذا الموقع عددًا محدودًا من ملفات تعريف الارتباط: واحد لتذكر لغتك المفضلة (الإنجليزية أو العربية)، وآخر — لموظفينا فقط — للحفاظ على تسجيل دخولهم إلى لوحة التحكم. لا نستخدم ملفات تعريف ارتباط للتتبع أو الإعلانات.",
  },
  {
    title: "خدمات الأطراف الثالثة",
    body: "قد نستخدم خدمة Resend لإرسال البريد الإلكتروني لإخطار فريقنا عند إرسالك استفسارًا أو طلب استبدال. تتلقى Resend فقط المعلومات اللازمة لإرسال ذلك الإشعار.",
  },
  {
    title: "الاحتفاظ بالبيانات وحقوقك",
    body: "نحتفظ بسجلات الاستفسارات وطلبات الاستبدال طالما لزم الأمر لمعالجة طلبك والاحتفاظ بسجلات العمل الأساسية. يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو حذفها في أي وقت من خلال التواصل معنا عبر البيانات أدناه.",
  },
];

export default function ArabicPrivacyPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-12 sm:py-16">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">سياسة الخصوصية</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
            توضح هذه السياسة المعلومات التي تجمعها Swiss Technology عند استخدامك لهذا الموقع، وكيفية
            استخدامها. نجمع الحد الأدنى اللازم للرد على استفساراتك وطلبات استبدال جهازك القديم — نحن
            لا نبيع بياناتك ولا نستخدمها لأي غرض آخر.
          </p>
        </div>
      </section>

      <section className="container-page py-12">
        <div className="mx-auto max-w-3xl space-y-8">
          {SECTIONS.map((section) => (
            <div key={section.title}>
              <h2 className="text-lg font-semibold text-ink">{section.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{section.body}</p>
            </div>
          ))}

          <div className="card p-6">
            <h2 className="text-base font-semibold text-ink">تواصل معنا</h2>
            <p className="mt-1.5 text-sm text-muted">
              لديك سؤال حول هذه السياسة؟ تواصل معنا عبر البريد الإلكتروني أو واتساب.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a href={`mailto:${SITE.email}`} className="btn btn-outline">
                <MailIcon className="h-4 w-4" />
                {SITE.email}
              </a>
              <a
                href={whatsappLink("مرحبًا، لدي سؤال حول الخصوصية.")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp"
              >
                <WhatsAppIcon className="h-[18px] w-[18px]" />
                واتساب
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
