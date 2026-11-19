import { AwardIcon, RotateCcwIcon, ShieldCheckIcon, StoreIcon, TruckIcon } from "@/components/icons";
import type { Copy } from "@/i18n/copy";

export function TrustStrip({ copy }: { copy: Copy }) {
  const isAr = copy.locale === "ar";

  const perks = [
    {
      icon: ShieldCheckIcon,
      title: isAr ? "ضمان لمدة سنة كاملة" : "1-Year Warranty Included",
      desc: isAr ? "كل جهاز مغطى بضمان معتمد" : "12-month coverage on every device",
    },
    {
      icon: TruckIcon,
      title: isAr ? "توصيل سريع في الإمارات" : "Next-Day UAE Delivery",
      desc: isAr ? "شحن آمن لدبي وأبوظبي وكافة المدن" : "Express delivery to your doorstep",
    },
    {
      icon: AwardIcon,
      title: isAr ? "فحص الجودة من ٣٢ نقطة" : "32-Point Quality Inspected",
      desc: isAr ? "فحص الشاشة والبطارية والكاميرات" : "Screen, battery & hardware verified",
    },
    {
      icon: RotateCcwIcon,
      title: isAr ? "استرجاع مجاني خلال ١٤ يومًا" : "14-Day Free Returns",
      desc: isAr ? "تجربة بدون أي مخاطرة" : "Hassle-free money-back guarantee",
    },
    {
      icon: StoreIcon,
      title: isAr ? "متجرنا في الشارقة" : "Visit Our Sharjah Store",
      desc: isAr ? "جرّب الجهاز شخصياً قبل الشراء" : "Inspect devices in person before buying",
    },
  ];

  return (
    <section className="container-page py-3 sm:py-4" aria-label={isAr ? "مميزات سويس تكنولوجي" : "Why Swiss Technology"}>
      <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-rule/70 bg-surface/50 p-3 sm:gap-3 sm:p-4 lg:grid-cols-5">
        {perks.map((perk, i) => (
          <div
            key={perk.title}
            className={`flex items-center gap-3 rounded-xl bg-white p-3 shadow-xs ring-1 ring-black/5 transition-all duration-300 hover:shadow-md hover:ring-brand/20 ${
              i === perks.length - 1 ? "col-span-2 sm:col-span-1 lg:col-span-1" : ""
            }`}
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/5 text-brand transition-colors duration-200">
              <perk.icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-xs font-bold text-ink sm:text-[13px]">{perk.title}</h3>
              <p className="truncate text-[11px] text-muted">{perk.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
