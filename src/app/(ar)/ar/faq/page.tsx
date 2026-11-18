import type { Metadata } from "next";
import { MessageIcon, WhatsAppIcon } from "@/components/icons";
import { GlowBackdrop, PageHero } from "@/components/premium";
import { formatAED } from "@/lib/format";
import { getStoreSettings } from "@/lib/settings";
import { SITE, whatsappLink } from "@/lib/site";
import { alternatesFor } from "@/lib/seo";

export const metadata: Metadata = {
  title: "الأسئلة الشائعة",
  description: "كل ما تحتاج معرفته عن شراء الأجهزة من متجرنا: الحالة والضمان والدفع والاستلام.",
  alternates: alternatesFor("/faq", "ar"),
};

const FAQS = [
  {
    q: "ما حالة الأجهزة المعروضة؟",
    a: "كل جهاز يُصنَّف كـ (جديد كالأصل، ممتاز، جيد، أو مقبول) بناءً على فحص دقيق للشاشة والهيكل وصحة البطارية. التصنيف الدقيق وأي آثار استخدام مذكورة دائمًا في صفحة المنتج قبل الشراء — لا نُخفي شيئًا.",
  },
  {
    q: "هل تأتي الأجهزة بضمان؟",
    a: "كل جهاز معتمد يشمل ضمانًا على الأجهزة والبرمجيات حتى 6 أشهر يغطي الأعطال غير المذكورة في وصفه، وتختلف مدته حسب الجهاز — نؤكدها لك قبل الشراء، وبعض الأجهزة تشمل سياسة استرجاع لمدة 30 يومًا أو ما تبقى من ضمان الشركة المصنعة. الشروط الدقيقة لكل جهاز مذكورة في صفحته.",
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
    q: "ما طرق الدفع المتاحة؟",
    a: "نقبل الدفع نقدًا أو بالبطاقة في المتجر، أو بتحويل بنكي، ويمكن دفع الطلبات التي نوصلها نقدًا عند التوصيل.",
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

const DELIVERY_Q = "كيف يتم التوصيل والاستلام؟";

/** The delivery answer, with the fee and free-delivery amount from Admin → Settings. */
function deliveryAnswer({ deliveryFee, freeDeliveryOver }: { deliveryFee: number; freeDeliveryOver: number }): string {
  const days = SITE.deliveryDays;
  const check = "يتم فحص كل جهاز مرة أخيرة قبل مغادرته المتجر.";
  if (deliveryFee <= 0) {
    return `الاستلام من متجرنا في الشارقة مجاني، والتوصيل داخل الإمارات مجاني أيضًا ويصل خلال ${days} أيام كحد أقصى. ${check}`;
  }
  const free = freeDeliveryOver > 0 ? `، ومجاني للطلبات من ${formatAED(freeDeliveryOver)} فأكثر` : "";
  return `الاستلام من متجرنا في الشارقة مجاني. يصل التوصيل داخل الإمارات خلال ${days} أيام كحد أقصى برسوم ${formatAED(deliveryFee)}${free}. ${check}`;
}

// Answers that change while home delivery is switched off in Admin → Settings.
const PICKUP_ONLY_ANSWERS: Record<string, string> = {
  "كيف يتم التوصيل والاستلام؟":
    "حاليًا يتم استلام الطلبات من متجرنا في الشارقة مجانًا، ولا يتوفر التوصيل في الوقت الحالي. سنراسلك عبر واتساب عندما يصبح جهازك جاهزًا. يتم فحص كل جهاز مرة أخيرة قبل مغادرته المتجر.",
};

export default async function ArabicFaqPage() {
  const settings = await getStoreSettings();
  const faqs = FAQS.map((faq) => {
    if (!settings.deliveryEnabled && PICKUP_ONLY_ANSWERS[faq.q]) return { ...faq, a: PICKUP_ONLY_ANSWERS[faq.q] };
    if (faq.q === DELIVERY_Q) return { ...faq, a: deliveryAnswer(settings) };
    return faq;
  });

  return (
    <>
      <PageHero
        eyebrow="مركز المساعدة"
        icon={MessageIcon}
        title="الأسئلة"
        accent="الشائعة"
        subtitle="كل ما تحتاج معرفته عن شراء الأجهزة من متجرنا: الحالة والضمان والدفع والاستلام. لم تجد إجابتك؟ راسلنا عبر واتساب."
      />

      <section className="container-page py-12">
        <div className="mx-auto max-w-3xl space-y-4">
          <div data-reveal className="card divide-y divide-line overflow-hidden">
            {faqs.map((faq) => (
              <details
                key={faq.q}
                className="group px-5 py-4 transition-colors hover:bg-surface/60 open:bg-surface/50 [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink transition group-open:text-brand">
                  {faq.q}
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line bg-white text-muted transition duration-300 group-open:rotate-45 group-open:border-brand group-open:bg-brand group-open:text-white">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{faq.a}</p>
              </details>
            ))}
          </div>

          <div data-reveal className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl bg-ink p-6 text-white shadow-[0_24px_60px_-36px_rgba(17,18,20,0.8)]">
            <GlowBackdrop dark />
            <div className="shine" aria-hidden="true" />
            <div className="relative">
              <h2 className="text-lg font-semibold">ما زال لديك سؤال؟</h2>
              <p className="mt-1 text-sm text-white/70">نرد عادةً خلال دقائق قليلة خلال ساعات العمل.</p>
            </div>
            <a
              href={whatsappLink("مرحبًا، لدي سؤال.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp relative"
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
