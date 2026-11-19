import type { Metadata } from "next";
import { PageHero, stagger } from "@/components/premium";
import { MailIcon, ShieldCheckIcon, WhatsAppIcon } from "@/components/icons";
import { returnsTermsText } from "@/lib/returns";
import { alternatesFor } from "@/lib/seo";
import { getStoreSettings } from "@/lib/settings";
import { SITE, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "الشروط والأحكام",
  description: "شروط شراء الأجهزة وحجزها مع Swiss Technology.",
  alternates: alternatesFor("/terms", "ar"),
};

// Change this date whenever the terms change.
const LAST_UPDATED = "19 نوفمبر 2026";

const SECTIONS = [
  {
    title: "الأجهزة وتقييم الحالة",
    body: "جميع الأجهزة مستعملة. تقييمات الحالة (كالجديد، ممتاز، جيد، مقبول) هي تقديرنا الخاص للآثار الشكلية، وليست شهادة من الشركة المصنعة؛ وكل جهاز معروض يعمل بشكل كامل. تُقرأ نسبة صحة البطارية عند عرض الجهاز وقد تتغير قليلًا مع الاستخدام العادي.",
  },
  {
    title: "الأسعار",
    body: "الأسعار بالدرهم الإماراتي وتشمل ضريبة القيمة المضافة. قد تتغير الأسعار المعروضة دون إشعار، لكن السعر المذكور في طلبك بعد تأكيده هو السعر الذي تدفعه.",
  },
  {
    title: "الطلبات عبر الموقع",
    body: "إرسال طلب عبر هذا الموقع هو طلب شراء. سنؤكده معك عبر الهاتف أو واتساب ونبلغك عندما يصبح جاهزًا. ما لم نتفق معك على التوصيل، يتم استلام الطلبات من متجرنا والدفع هناك بطرق الدفع المعروضة عند إتمام الطلب. إذا لم يعد الجهاز متوفرًا أو احتوى العرض على خطأ واضح، فقد نلغي الطلب — ولن يُطلب منك دفع أي مبلغ.",
  },
  {
    title: "الحجوزات",
    body: "يحجز الحجز الجهاز لمدة 24 ساعة. الحجز ليس عملية بيع مكتملة — سنؤكد التفاصيل معك عبر الهاتف أو واتساب. الحجوزات غير المؤكدة خلال مدة الحجز تعود إلى قائمة المنتجات.",
  },
  {
    title: "الضمان",
    body: "تشمل الأجهزة المعتمدة ضمانًا على الأجهزة والبرمجيات حتى 6 أشهر من تاريخ استلامك للجهاز (أو وصوله إليك إذا قمنا بالتوصيل). تختلف مدة الضمان حسب الجهاز؛ ونؤكد لك مدة ضمان جهازك قبل الشراء. يغطي الضمان الأعطال غير المذكورة في وصف المنتج، ولا يغطي الأضرار العرضية أو أضرار السوائل أو العبث بالجهاز بعد الشراء.",
  },
  {
    id: "returns",
    title: "الإرجاع",
    body: "إذا ظهر في الجهاز عطل مشمول بالضمان خلال فترة الضمان، أحضره مع فاتورتك وسنقوم بإصلاحه أو استبداله، أو نرد لك المبلغ إذا تعذّر ذلك. يجب إرجاع الأجهزة بالحالة التي بيعت بها.",
  },
  {
    title: "حدود المسؤولية",
    body: "نبذل عناية معقولة لوصف كل جهاز بدقة، لكننا غير مسؤولين عن أي خسائر غير مباشرة أو تبعية ناتجة عن استخدامك لهذا الموقع.",
  },
  {
    title: "التغييرات والقانون الواجب التطبيق",
    body: "قد نحدّث هذه الشروط؛ وتنطبق على طلبك النسخة المعروضة هنا وقت إرساله. تخضع هذه الشروط لقوانين دولة الإمارات العربية المتحدة كما تُطبَّق في إمارة الشارقة.",
  },
];

export default async function ArabicTermsPage() {
  // The return window is the one set in Admin → Settings, the same number My account and the FAQ use.
  const settings = await getStoreSettings();
  const returnWindow = returnsTermsText(settings.returnWindowDays, "ar");
  const sections = SECTIONS.map((section) =>
    section.id === "returns" && returnWindow ? { ...section, body: `${returnWindow} ${section.body}` } : section,
  );

  return (
    <>
      <PageHero
        compact
        eyebrow={`آخر تحديث: ${LAST_UPDATED}`}
        icon={ShieldCheckIcon}
        title="الشروط"
        accent="والأحكام"
        subtitle="تحكم هذه الشروط الطلبات والحجوزات مع Swiss Technology في الشارقة، الإمارات العربية المتحدة. طلبك أو حجزك لجهاز يعني موافقتك عليها. لا شيء في هذه الشروط يحد من حقوقك بموجب قانون حماية المستهلك في دولة الإمارات."
      />

      <section className="container-page py-12">
        <div className="mx-auto max-w-3xl space-y-4">
          {sections.map((section, index) => (
            <div key={section.title} id={section.id} data-reveal style={stagger(index % 3)} className="card scroll-mt-28 p-6">
              <h2 className="flex items-center gap-2.5 text-lg font-semibold text-ink"><span className="h-4 w-1 rounded-full bg-gradient-to-b from-brand to-orange-500" aria-hidden="true" />{section.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{section.body}</p>
            </div>
          ))}

          <div className="card p-6">
            <h2 className="text-base font-semibold text-ink">تواصل معنا</h2>
            <p className="mt-1.5 text-sm text-muted">
              لديك سؤال حول هذه الشروط؟ تواصل معنا عبر البريد الإلكتروني أو واتساب.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a href={`mailto:${SITE.email}`} className="btn btn-outline max-w-full">
                <MailIcon className="h-4 w-4 shrink-0" />
                <span className="min-w-0 truncate" dir="ltr">
                  {SITE.email}
                </span>
              </a>
              <a
                href={whatsappLink("مرحبًا، لدي سؤال حول الشروط.")}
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
