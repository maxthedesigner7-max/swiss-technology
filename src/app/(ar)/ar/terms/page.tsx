import type { Metadata } from "next";
import { MailIcon, WhatsAppIcon } from "@/components/icons";
import { SITE, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "الشروط والأحكام",
  description: "شروط استخدام موقع Swiss Technology.",
};

const SECTIONS = [
  {
    title: "عن هذا الموقع",
    body: "تعرض Swiss Technology أجهزة إلكترونية مستعملة ومعتمدة للبيع. هذا الموقع هو أداة عرض واستفسار فقط — لا يقوم بمعالجة المدفوعات أو إتمام عمليات البيع مباشرة. تتم جميع عمليات الشراء عبر الهاتف أو واتساب أو حضوريًا.",
  },
  {
    title: "المنتجات وتقييم الحالة",
    body: "نفحص كل جهاز ونقيّم حالته قبل عرضه (كالجديد، ممتاز، جيد، أو مقبول)، ونصف حالته بأمانة وفق تقييمنا. هذه التقييمات هي تقديرنا الخاص، وليست شهادة من الشركة المصنعة. الصور هي للجهاز الفعلي حيثما أمكن؛ وفي حال استخدام صور توضيحية، سيُذكر ذلك في المنتج.",
  },
  {
    title: "عمليات الشراء",
    body: "الأسعار معروضة بالدرهم الإماراتي وقد تتغير دون إشعار مسبق حتى تأكيد البيع. ظهور منتج على الموقع لا يعني بالضرورة توفره — يُرجى التأكد معنا قبل الزيارة أو تحويل أي مبلغ. تُطبَّق شروط الضمان، إن وُجدت، كما هو مذكور في صفحة المنتج.",
  },
  {
    title: "استبدال الأجهزة القديمة",
    body: "إرسال طلب استبدال لا يُعد التزامًا مُلزمًا من أي من الطرفين. أي عرض سعر قبل معاينة جهازك حضوريًا هو تقدير أولي فقط؛ ويُحدَّد العرض النهائي بعد معاينة الجهاز.",
  },
  {
    title: "التغييرات على هذا الموقع",
    body: "قد نقوم بتحديث المنتجات والأسعار وهذه الشروط في أي وقت دون إشعار مسبق. استمرارك في استخدام الموقع بعد أي تغييرات يعني موافقتك على الشروط المحدثة.",
  },
  {
    title: "حدود المسؤولية",
    body: "نبذل جهدًا معقولًا لوصف الأجهزة بدقة، لكننا غير مسؤولين عن أي خسائر غير مباشرة أو تبعية ناتجة عن استخدامك لهذا الموقع. لا شيء هنا يحد من أي حقوق تكفلها لك قوانين حماية المستهلك المعمول بها.",
  },
];

export default function ArabicTermsPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-12 sm:py-16">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">الشروط والأحكام</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
            تحكم هذه الشروط استخدامك لموقع Swiss Technology. تصفحك للموقع أو تواصلك معنا من خلاله يعني
            موافقتك عليها.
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
