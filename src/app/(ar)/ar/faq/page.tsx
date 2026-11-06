import type { Metadata } from "next";
import { WhatsAppIcon } from "@/components/icons";
import { getStoreSettings } from "@/lib/settings";
import { whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "الأسئلة الشائعة",
  description: "كل ما تحتاج معرفته عن الشراء والبيع واستبدال الأجهزة معنا.",
};

const FAQS = [
  {
    q: "ما حالة الأجهزة المعروضة؟",
    a: "كل جهاز يُصنَّف كـ (جديد كالأصل، ممتاز، جيد، أو مقبول) بناءً على فحص دقيق للشاشة والهيكل وصحة البطارية. التصنيف الدقيق وأي آثار استخدام مذكورة دائمًا في صفحة المنتج قبل الشراء — لا نُخفي شيئًا.",
  },
  {
    q: "هل تأتي الأجهزة بضمان؟",
    a: "معظم المنتجات تشمل ضمانًا لمدة 7 أيام يغطي الأعطال الوظيفية، وبعض الأجهزة تشمل سياسة استرجاع لمدة 30 يومًا أو ما تبقى من ضمان الشركة المصنعة. الشروط الدقيقة لكل جهاز مذكورة في صفحته.",
  },
  {
    q: "هل يمكنني إرجاع الجهاز إذا غيّرت رأيي؟",
    a: "إذا لم يطابق الجهاز الحالة المذكورة أو ظهر به عطل وظيفي، تواصل معنا خلال فترة الضمان وسنقوم بالإصلاح أو الاستبدال أو استرداد المبلغ. بالنسبة لتغيير الرأي، راجع سياسة الاسترجاع الخاصة بكل منتج — بعض الأجهزة تشمل فترة 30 يومًا.",
  },
  {
    q: "كيف يتم التوصيل والاستلام؟",
    a: "يمكنك استلام جهازك مجانًا من متجرنا، أو يمكننا ترتيب التوصيل — راسلنا عبر واتساب مع موقعك لمعرفة التفاصيل والرسوم. يتم فحص كل جهاز مرة أخيرة قبل مغادرته المتجر.",
  },
  {
    q: "كيف يعمل استبدال جهازي القديم؟",
    a: "أخبرنا بالعلامة التجارية والموديل وحالة جهازك عبر نموذج «بيع جهازك». سنرد عليك بعرض سعر عادل — إذا وافقت، أحضره إلينا (أو رتّب استلامًا) واحصل على المبلغ فورًا بعد فحص سريع.",
  },
  {
    q: "ما طرق الدفع المتاحة؟",
    a: "نقبل الدفع نقدًا أو بالبطاقة أو تحويلًا بنكيًا في المتجر. معظم الأجهزة مؤهلة أيضًا للتقسيط بدون فوائد على 4 دفعات عبر Tabby أو Tamara عند الدفع.",
  },
  {
    q: "كيف أتأكد أن الجهاز غير مسروق أو محظور؟",
    a: "نتحقق من رقم IMEI وحالة التفعيل لكل جهاز قبل عرضه، لتشتري بثقة تامة. إذا أردت التحقق بنفسك قبل الشراء، يسعدنا مشاركة رقم IMEI عند الطلب.",
  },
  {
    q: "هل يمكنني معاينة الجهاز شخصيًا قبل الشراء؟",
    a: "نعم — متجرنا يرحب بالزيارات المباشرة، ويمكنك تجربة أي جهاز قبل الشراء. إذا تعذّر عليك الحضور، راسلنا عبر واتساب ويمكننا إرسال صور إضافية أو إجراء مكالمة فيديو سريعة.",
  },
];

// Answers that change while home delivery is switched off in Admin → Settings.
const PICKUP_ONLY_ANSWERS: Record<string, string> = {
  "كيف يتم التوصيل والاستلام؟":
    "حاليًا يتم استلام الطلبات من متجرنا في الشارقة مجانًا، ولا يتوفر التوصيل في الوقت الحالي. سنراسلك عبر واتساب عندما يصبح جهازك جاهزًا. يتم فحص كل جهاز مرة أخيرة قبل مغادرته المتجر.",
};

export default async function ArabicFaqPage() {
  const { deliveryEnabled } = await getStoreSettings();
  const faqs = FAQS.map((faq) =>
    !deliveryEnabled && PICKUP_ONLY_ANSWERS[faq.q] ? { ...faq, a: PICKUP_ONLY_ANSWERS[faq.q] } : faq,
  );

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-12 sm:py-16">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">الأسئلة الشائعة</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
            كل ما تحتاج معرفته عن الشراء والبيع واستبدال الأجهزة معنا. لم تجد إجابتك؟ راسلنا عبر
            واتساب.
          </p>
        </div>
      </section>

      <section className="container-page py-12">
        <div className="mx-auto max-w-3xl space-y-4">
          {faqs.map((faq) => (
            <details key={faq.q} className="card p-5">
              <summary className="cursor-pointer text-sm font-semibold text-ink">{faq.q}</summary>
              <p className="mt-3 text-sm leading-relaxed text-muted">{faq.a}</p>
            </details>
          ))}

          <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
            <div>
              <h2 className="text-base font-semibold text-ink">ما زال لديك سؤال؟</h2>
              <p className="mt-1 text-sm text-muted">نرد عادةً خلال دقائق قليلة خلال ساعات العمل.</p>
            </div>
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
