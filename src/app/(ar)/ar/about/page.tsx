import type { Metadata } from "next";
import Link from "next/link";
import { CheckIcon, WhatsAppIcon } from "@/components/icons";
import { whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "من نحن",
  description: "متجر الشارقة المتخصص في بيع أجهزة آيفون وآيباد ولابتوب مستعملة ومفحوصة الجودة.",
};

const STEPS = [
  {
    n: "01",
    title: "التوريد",
    body: "نشتري الأجهزة مباشرة من أفراد موثوقين وعبر عمليات الاستبدال — بدون موردين مجهولين.",
  },
  {
    n: "02",
    title: "الفحص",
    body: "يخضع كل جهاز لفحص شامل: الشاشة، صحة البطارية، المنافذ، الكاميرات، الأزرار والمزيد.",
  },
  {
    n: "03",
    title: "التقييم",
    body: "نمنح تقييمًا صادقًا للحالة بناءً على المظهر والأداء — بدون مفاجآت عند الاستلام.",
  },
  {
    n: "04",
    title: "العرض",
    body: "لا يُعرض للبيع إلا الأجهزة التي تجتاز الفحص، وبأسعار عادلة تتناسب مع حالتها الفعلية في السوق.",
  },
];

const GRADES = [
  {
    name: "كالجديد",
    body: "لا توجد علامات استخدام ظاهرة. صحة بطارية كاملة. لا يكاد يُميّز عن الجديد.",
  },
  {
    name: "ممتاز",
    body: "علامات استخدام طفيفة عند الفحص الدقيق. يعمل بكامل كفاءته وبطارية بحالة جيدة.",
  },
  {
    name: "جيد",
    body: "تآكل بسيط يتوافق مع الاستخدام العادي — خدوش أو علامات صغيرة. يعمل بكامل كفاءته.",
  },
  {
    name: "مقبول",
    body: "تآكل ملحوظ في المظهر لكنه يعمل بكامل كفاءته. خيار ممتاز من ناحية القيمة.",
  },
];

export default function ArabicAboutPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-12 sm:py-16">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">من نحن</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
            تقنية مستعملة يمكنك الوثوق بها، من فريق يفحص كل التفاصيل.
          </p>
        </div>
      </section>

      <section className="container-page py-12">
        <p className="max-w-3xl text-base leading-relaxed text-ink-soft">
          Swiss Technology هو متجر مقره الشارقة متخصص في بيع أجهزة آيفون وآيباد ولابتوب مستعملة
          ومفحوصة الجودة. نؤمن بأن شراء الأجهزة المستعملة لا يجب أن يكون مجازفة — كل جهاز يُفحص
          ويُقيَّم ويُسعَّر بصدق قبل أن يصلك.
        </p>

        <h2 className="mt-10 text-2xl font-bold tracking-tight text-ink">كيف نعمل</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <div key={step.n} className="card p-5">
              <p className="font-mono text-xs font-bold text-brand">{step.n}</p>
              <h3 className="mt-2 text-base font-semibold text-ink">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-surface py-12">
        <div className="container-page">
          <h2 className="text-2xl font-bold tracking-tight text-ink">شرح تقييمات الحالة</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            يعرض كل منتج أحد هذه التقييمات الأربعة لتعرف بالضبط ما تتوقعه.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GRADES.map((grade) => (
              <div key={grade.name} className="card p-5">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <CheckIcon className="h-4 w-4 text-emerald-600" />
                  {grade.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{grade.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-12">
        <div className="card flex flex-wrap items-center justify-between gap-4 p-7">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-ink">مستعد للتصفح؟</h2>
            <p className="mt-1.5 text-sm text-muted">
              اطّلع على ما هو متوفر حاليًا، أو راسلنا إذا كانت لديك أسئلة أولاً.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/ar/shop" className="btn btn-primary">
              تصفح جميع الأجهزة
            </Link>
            <a
              href={whatsappLink("مرحبًا، لدي سؤال.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              واتساب
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
