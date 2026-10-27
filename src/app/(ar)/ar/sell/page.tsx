import type { Metadata } from "next";
import { WhatsAppIcon } from "@/components/icons";
import { TradeInForm } from "@/components/trade-in-form";
import { whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "بيع جهازك",
  description: "حوّل جهازك القديم إلى نقود — نشتري آيفون وهواتف أندرويد وآيباد وأجهزة لابتوب.",
};

const STEPS = [
  { n: "01", title: "أخبرنا عنه", body: "شارك تفاصيل جهازك وحالته أدناه." },
  { n: "02", title: "احصل على عرض سعر", body: "سنراجع التفاصيل ونرد عليك بعرض عادل." },
  { n: "03", title: "احصل على المبلغ", body: "أحضره إلينا، نفحصه معًا، وتحصل على المبلغ فورًا." },
];

export default function ArabicSellPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-12 sm:py-16">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">بيع جهازك</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
            حوّل جهازك القديم إلى نقود. نشتري آيفون وهواتف أندرويد وآيباد وأجهزة لابتوب والمزيد — سواء
            كانت تعمل أو لا. أخبرنا عن جهازك أدناه وسنرد عليك بعرض سعر عادل.
          </p>
        </div>
      </section>

      <section className="container-page grid gap-8 py-12 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <div className="space-y-4">
            {STEPS.map((step) => (
              <div key={step.n} className="card flex items-start gap-4 p-5">
                <span className="font-mono text-xs font-bold text-brand">{step.n}</span>
                <div>
                  <h2 className="text-sm font-semibold text-ink">{step.title}</h2>
                  <p className="mt-1 text-sm text-muted">{step.body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="card mt-6 p-6">
            <h2 className="text-base font-semibold text-ink">احصل على تقدير فوري</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              تقدير سريع قبل تعبئة النموذج أدناه — يتم تأكيد العرض النهائي دائمًا بعد معاينة الجهاز.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="estimate-value">
                  كم تبلغ قيمته الجديدة / كم دفعت مقابله؟
                </label>
                <div className="flex items-center gap-2">
                  <input id="estimate-value" type="number" className="field" placeholder="0" />
                  <span className="text-sm text-muted">AED</span>
                </div>
              </div>
              <div>
                <label className="label" htmlFor="estimate-condition">
                  الحالة
                </label>
                <select id="estimate-condition" className="field" defaultValue="Excellent">
                  <option value="unclear">غير متأكد</option>
                  <option value="Like New">كالجديد</option>
                  <option value="Excellent">ممتاز</option>
                  <option value="Good">جيد</option>
                  <option value="Fair">مقبول</option>
                  <option value="broken">لا يعمل / معطل</option>
                </select>
              </div>
            </div>
            <p className="mt-3 text-xs text-faint">
              تقدير فقط، مبني على نطاقات نموذجية حسب الحالة — وليس عرضًا نهائيًا. أرسل النموذج أدناه
              للحصول على عرض حقيقي.
            </p>
          </div>

          <a
            href={whatsappLink("مرحبًا، أريد بيع جهاز.")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp mt-6 w-full justify-center"
          >
            <WhatsAppIcon className="h-[18px] w-[18px]" />
            تفضل واتساب؟ راسلنا بدلاً من ذلك
          </a>
        </div>

        <TradeInForm />
      </section>
    </>
  );
}
