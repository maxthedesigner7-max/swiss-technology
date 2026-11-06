import type { Metadata } from "next";
import { MailIcon, WhatsAppIcon } from "@/components/icons";
import { SITE, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "الشروط والأحكام",
  description: "شروط الشراء والحجز وبيع الأجهزة مع Swiss Technology.",
};

// Change this date whenever the terms change.
const LAST_UPDATED = "28 أكتوبر 2026";

const SECTIONS = [
  {
    title: "الأجهزة وتقييم الحالة",
    body: "جميع الأجهزة مستعملة. تقييمات الحالة (كالجديد، ممتاز، جيد، مقبول) هي تقديرنا الخاص للآثار الشكلية، وليست شهادة من الشركة المصنعة؛ وكل جهاز معروض يعمل بشكل كامل. تُقرأ نسبة صحة البطارية عند عرض الجهاز وقد تتغير قليلًا مع الاستخدام العادي.",
  },
  {
    title: "الأسعار",
    body: "الأسعار بالدرهم الإماراتي وتشمل ضريبة القيمة المضافة. قد تتغير الأسعار المعروضة دون إشعار، لكن السعر المذكور في طلبك بعد تأكيده هو السعر الذي تدفعه. خطط التقسيط المقدمة عبر جهات خارجية تخضع لموافقة تلك الجهات وشروطها.",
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
    body: "تشمل الأجهزة المعتمدة ضمانًا لمدة 7 أيام من تاريخ استلامك للجهاز (أو وصوله إليك إذا قمنا بالتوصيل). يغطي الضمان الأعطال الوظيفية غير المذكورة في وصف المنتج، ولا يغطي الأضرار العرضية أو أضرار السوائل أو العبث بالجهاز بعد الشراء.",
  },
  {
    title: "الإرجاع",
    body: "إذا ظهر في الجهاز عطل مشمول بالضمان خلال فترة الضمان، أحضره مع فاتورتك وسنقوم بإصلاحه أو استبداله، أو نرد لك المبلغ إذا تعذّر ذلك. يجب إرجاع الأجهزة بالحالة التي بيعت بها.",
  },
  {
    title: "استبدال الأجهزة وشراؤها",
    body: "إرسال طلب استبدال لا يُعد التزامًا من أي من الطرفين. أي عرض سعر قبل معاينة جهازك حضوريًا هو تقدير أولي فقط. تؤكد أن أي جهاز تبيعه لنا ملكك وغير مُبلّغ عنه كمفقود أو مسروق، وقد نطلب إثبات الهوية ونسجّل الرقم التسلسلي / IMEI للجهاز.",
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

export default function ArabicTermsPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-12 sm:py-16">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">الشروط والأحكام</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
            تحكم هذه الشروط الطلبات والحجوزات وعمليات استبدال الأجهزة وشرائها مع Swiss Technology في الشارقة،
            الإمارات العربية المتحدة. طلبك أو حجزك أو بيعك جهازًا لنا يعني موافقتك عليها. لا شيء في هذه
            الشروط يحد من حقوقك بموجب قانون حماية المستهلك في دولة الإمارات.
          </p>
          <p className="mt-2 text-xs text-faint">آخر تحديث: {LAST_UPDATED}</p>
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
              لديك سؤال حول هذه الشروط؟ تواصل معنا عبر البريد الإلكتروني أو واتساب.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a href={`mailto:${SITE.email}`} className="btn btn-outline">
                <MailIcon className="h-4 w-4" />
                {SITE.email}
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
