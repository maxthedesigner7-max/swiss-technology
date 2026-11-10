import type { Metadata } from "next";
import { PageHero, stagger } from "@/components/premium";
import { MailIcon, ShieldCheckIcon, WhatsAppIcon } from "@/components/icons";
import { SITE, whatsappLink } from "@/lib/site";
import { alternatesFor } from "@/lib/seo";

export const metadata: Metadata = {
  title: "سياسة الخصوصية",
  description: "ما الذي تجمعه Swiss Technology عند الطلب أو الحجز أو التواصل معنا — وكيف نستخدمه.",
  alternates: alternatesFor("/privacy", "ar"),
};

// Change this date whenever the policy text changes.
const LAST_UPDATED = "10 نوفمبر 2026";

const SECTIONS = [
  {
    title: "المعلومات التي نجمعها",
    body: "بيانات التواصل: اسمك ورقم هاتفك وبريدك الإلكتروني، وعنوانك فقط إذا قمنا بالتوصيل إليك. الطلبات والحجوزات: الأجهزة والأسعار وحالة الدفع والاستلام والفاتورة الضريبية لكل عملية شراء. الأرقام التسلسلية / IMEI للأجهزة التي نبيعها لك، لنتمكن من تطبيق الضمان والتأكد من أن الجهاز غير مُبلّغ عنه كمفقود أو مسروق. الرسائل التي ترسلها عبر نماذج التواصل أو الحجز أو عبر واتساب، وملاحظات موظفينا حول طلبك. وبيانات تقنية: عنوان IP الخاص بك يُحفظ لفترة قصيرة لمنع إساءة استخدام النماذج، إضافة إلى سجلات الخادم المعتادة. كما نحصي عدد مشاهدات صفحات المنتجات دون ربطها بهويتك.",
  },
  {
    title: "كيف نستخدم معلوماتك",
    body: "لتأكيد طلبك أو حجزك وتجهيزه وإبلاغك عندما يصبح جاهزًا؛ لإصدار الفواتير الضريبية والاحتفاظ بسجلات المبيعات التي يفرضها القانون؛ لمعالجة طلبات الضمان والإرجاع والاسترداد؛ وللرد على أسئلتك والحفاظ على أمان الموقع وسجلاتنا. لا نرسل رسائل تسويقية إلا إذا طلبت ذلك.",
  },
  {
    title: "ملفات تعريف الارتباط ومتصفحك",
    body: "تُحفظ سلة التسوق وقائمة الأمنيات في متصفحك فقط، وليس على خوادمنا، وتُحذف عند إفراغها أو مسح بيانات المتصفح. لا نستخدم ملفات تعريف ارتباط للتحليلات أو الإعلانات أو التتبع. ملف تعريف الارتباط الوحيد الذي يضعه هذا الموقع هو ملف تسجيل الدخول الخاص بموظفينا.",
  },
  {
    title: "مع من نشارك معلوماتك",
    body: "لا نبيع معلوماتك الشخصية ولا نؤجرها ولا نتاجر بها أبدًا. نشاركها فقط مع: الشركة التي تستضيف موقعنا وقاعدة بياناتنا وتحفظها نيابةً عنا؛ وواتساب (Meta) للمحادثات التي تختار إجراءها معنا هناك؛ والجهات الرسمية مثل الشرطة أو الهيئة الاتحادية للضرائب عندما يفرض القانون ذلك.",
  },
  {
    title: "مدة الاحتفاظ بالبيانات",
    body: "نحتفظ بالطلبات والفواتير وسجلات المبيعات الأخرى لمدة خمس سنوات على الأقل وفقًا لمتطلبات ضريبة القيمة المضافة في الإمارات. أما الاستفسارات التي لم تنتهِ بعملية بيع فنحذفها عندما لا نعود بحاجة إليها لمساعدتك.",
  },
  {
    title: "حقوقك",
    body: "يمكنك طلب نسخة من المعلومات التي نحتفظ بها عنك، أو طلب تصحيحها، أو حذفها — باستثناء السجلات التي يُلزمنا القانون بالاحتفاظ بها. تواصل معنا عبر واتساب أو البريد الإلكتروني أو في المتجر، وسنرد في أقرب وقت ممكن.",
  },
  {
    title: "التغييرات على هذه السياسة",
    body: "إذا غيّرنا هذه السياسة فسنحدّثها هنا ونغيّر التاريخ في أعلى الصفحة.",
  },
];

export default function ArabicPrivacyPage() {
  return (
    <>
      <PageHero
        compact
        eyebrow={`آخر تحديث: ${LAST_UPDATED}`}
        icon={ShieldCheckIcon}
        title="سياسة"
        accent="الخصوصية"
        subtitle="توضح هذه السياسة المعلومات التي تجمعها Swiss Technology عندما تطلب جهازًا أو تحجزه أو تتواصل معنا، وسبب الاحتفاظ بها ومدته. نجمع الحد الأدنى اللازم فقط — ولا نبيع بياناتك أبدًا."
      />

      <section className="container-page py-12">
        <div className="mx-auto max-w-3xl space-y-4">
          {SECTIONS.map((section, index) => (
            <div key={section.title} data-reveal style={stagger(index % 3)} className="card p-6">
              <h2 className="flex items-center gap-2.5 text-lg font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />{section.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{section.body}</p>
            </div>
          ))}

          <div className="card p-6">
            <h2 className="text-base font-semibold text-ink">تواصل معنا</h2>
            <p className="mt-1.5 text-sm text-muted">
              لديك سؤال حول هذه السياسة؟ تواصل معنا عبر البريد الإلكتروني أو واتساب.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a href={`mailto:${SITE.email}`} className="btn btn-outline max-w-full">
                <MailIcon className="h-4 w-4 shrink-0" />
                <span className="min-w-0 truncate" dir="ltr">
                  {SITE.email}
                </span>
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
