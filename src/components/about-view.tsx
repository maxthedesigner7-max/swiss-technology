import Link from "next/link";
import type { ComponentType } from "react";
import {
  ArrowRightIcon,
  BatteryIcon,
  CheckIcon,
  ChipIcon,
  ClipboardIcon,
  ClockIcon,
  CodeIcon,
  MapPinIcon,
  SearchIcon,
  ShieldCheckIcon,
  SparkleIcon,
  StarIcon,
  StoreIcon,
  TagIcon,
  TruckIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { delay, IconTile, SectionHeading, stagger } from "@/components/premium";
import { StoreMapSection } from "@/components/store-map";
import { dictionaries, type Copy, type Locale } from "@/i18n/copy";
import {
  CONDITION_STYLES,
  SITE,
  whatsappLink,
} from "@/lib/site";

/**
 * The About page, shared by the English and Arabic storefronts so both get the
 * same layout. Motion is the CSS-only kind from globals.css (animate-*,
 * data-reveal), which is skipped for visitors who ask for reduced motion.
 */

type Icon = ComponentType<{ className?: string }>;
type GradeKey = "Like New" | "Excellent" | "Good" | "Fair";

const GRADE_LEVEL: Record<GradeKey, number> = { "Like New": 4, Excellent: 3, Good: 2, Fair: 1 };
const GRADE_BAR: Record<GradeKey, string> = {
  "Like New": "bg-emerald-500",
  Excellent: "bg-sky-500",
  Good: "bg-amber-500",
  Fair: "bg-orange-500",
};

const TEXT = {
  en: {
    eyebrow: "About Swiss Technology",
    titleLead: "Certified pre-owned tech,",
    titleAccent: "honestly graded.",
    intro:
      "We source, inspect and sell pre-owned phones, tablets and laptops. Every device is checked before it goes on the shelf, graded honestly, and priced to reflect its real condition — no surprises when you open the box.",
    browse: "Browse the catalogue",
    ask: "Ask on WhatsApp",
    askMessage: "Hi Swiss Technology, I have a question.",
    art: {
      report: "Inspection report",
      battery: "Battery health",
      checks: ["Screen", "Ports & buttons", "Cameras", "Factory reset"],
      grade: "Grade",
      gradeValue: "Excellent",
      warranty: "Up to 6 months",
      warrantySub: "warranty",
      tested: "Inspected & tested",
    },
    stats: {
      inStock: "devices in stock now",
      warrantyPrefix: "Up to",
      warrantyValue: "6",
      warrantyUnit: "months",
      warranty: "hardware & software warranty",
      grades: "honest condition grades",
      daysValue: "7",
      daysUnit: "days",
      days: "open every day of the week",
    },
    promise: {
      eyebrow: "Our promise",
      title: "Up to 6 months hardware & software warranty",
      body: "Buying pre-owned shouldn't feel like a gamble. Every certified device leaves our store covered, so if something goes wrong, we put it right.",
      hardware: {
        title: "Hardware cover",
        body: "Functional faults in the device itself. Bring it back with your invoice and we'll repair or replace it — or refund you if we can't.",
      },
      software: {
        title: "Software cover",
        body: "System and software problems are covered too. Our team gets the device working the way it should.",
      },
      note: "How long the cover lasts depends on the device, up to 6 months — we confirm yours before you buy.",
    },
    process: {
      title: "How we work",
      subtitle: "Every device takes the same four steps before it reaches you.",
      steps: [
        { title: "Sourcing", body: "We stock devices from trusted, known suppliers — no anonymous sources." },
        { title: "Inspection", body: "A full check of the screen, battery health, ports, cameras, buttons and more, then a factory reset." },
        { title: "Grading", body: "An honest grade for how it looks and performs — no surprises when you open the box." },
        { title: "Listing", body: "Only devices that pass go on sale, priced fairly for their real condition." },
      ],
    },
    grades: {
      title: "Condition grades, explained",
      subtitle: "Every listing carries one of these four grades, so you know exactly what to expect.",
      meter: "Condition",
      items: {
        "Like New": "No visible signs of use and full battery health. Hard to tell from new.",
        Excellent: "Minor marks you'd only spot up close. Works perfectly, with a healthy battery.",
        Good: "Light wear from normal use — small scratches or marks. Works perfectly.",
        Fair: "Noticeable cosmetic wear, but fully functional. The best value pick.",
      },
    },
    why: {
      title: "Why people buy from us",
      items: [
        "Honest condition grades",
        "Real battery health figures",
        "Up to 6-month hardware & software warranty",
        "Straight answers on WhatsApp",
        "Reserve any device for 24 hours",
      ],
      pickupDelivery: "Pickup in Sharjah, delivery available",
      pickupOnly: "Free pickup from our Sharjah store",
    },
    reviews: {
      title: "What customers say",
      items: [
        {
          quote: "Bought an iPhone that looked brand new for half the price. They were upfront about the battery health before I even asked.",
          name: "Fatima R.",
          detail: "Bought iPhone 14 Pro",
        },
        {
          quote: "Easy WhatsApp back-and-forth, picked up the laptop same day. Exactly as described, no surprises.",
          name: "James T.",
          detail: "Bought MacBook Pro",
        },
      ],
    },
  },
  ar: {
    eyebrow: "من نحن",
    titleLead: "تقنية مستعملة",
    titleAccent: "يمكنك الوثوق بها.",
    intro:
      "Swiss Technology هو متجر مقره الشارقة متخصص في بيع أجهزة آيفون وآيباد ولابتوب مستعملة ومفحوصة الجودة. نؤمن بأن شراء الأجهزة المستعملة لا يجب أن يكون مجازفة — كل جهاز يُفحص ويُقيَّم ويُسعَّر بصدق قبل أن يصلك.",
    browse: "تصفح جميع الأجهزة",
    ask: "اسألنا عبر واتساب",
    askMessage: "مرحبًا، لدي سؤال.",
    art: {
      report: "تقرير الفحص",
      battery: "صحة البطارية",
      checks: ["الشاشة", "المنافذ والأزرار", "الكاميرات", "إعادة ضبط المصنع"],
      grade: "التقييم",
      gradeValue: "ممتاز",
      warranty: "حتى 6 أشهر",
      warrantySub: "ضمان",
      tested: "مفحوص ومُختبَر",
    },
    stats: {
      inStock: "جهاز متوفر الآن",
      warrantyPrefix: "حتى",
      warrantyValue: "6",
      warrantyUnit: "أشهر",
      warranty: "ضمان على الأجهزة والبرمجيات",
      grades: "تقييمات صادقة للحالة",
      daysValue: "7",
      daysUnit: "أيام",
      days: "مفتوح طوال أيام الأسبوع",
    },
    promise: {
      eyebrow: "وعدنا لك",
      title: "ضمان حتى 6 أشهر على الأجهزة والبرمجيات",
      body: "شراء جهاز مستعمل لا يجب أن يكون مجازفة. كل جهاز معتمد يخرج من متجرنا مشمولًا بالضمان، وإذا حدث أي خلل فنحن نصلحه.",
      hardware: {
        title: "ضمان الأجهزة",
        body: "الأعطال الوظيفية في الجهاز نفسه. أحضره مع فاتورتك وسنصلحه أو نستبدله، أو نرد لك المبلغ إذا تعذّر ذلك.",
      },
      software: {
        title: "ضمان البرمجيات",
        body: "مشاكل النظام والبرمجيات مشمولة أيضًا. يعيد فريقنا الجهاز ليعمل كما يجب.",
      },
      note: "تختلف مدة الضمان حسب الجهاز وتصل حتى 6 أشهر — نؤكد لك المدة قبل الشراء.",
    },
    process: {
      title: "كيف نعمل",
      subtitle: "يمر كل جهاز بالخطوات الأربع نفسها قبل أن يصلك.",
      steps: [
        { title: "التوريد", body: "نوفّر أجهزتنا من موردين موثوقين ومعروفين — بدون مصادر مجهولة." },
        { title: "الفحص", body: "يخضع كل جهاز لفحص شامل: الشاشة، صحة البطارية، المنافذ، الكاميرات، الأزرار والمزيد." },
        { title: "التقييم", body: "نمنح تقييمًا صادقًا للحالة بناءً على المظهر والأداء — بدون مفاجآت عند الاستلام." },
        { title: "العرض", body: "لا يُعرض للبيع إلا الأجهزة التي تجتاز الفحص، وبأسعار عادلة تتناسب مع حالتها الفعلية." },
      ],
    },
    grades: {
      title: "شرح تقييمات الحالة",
      subtitle: "يعرض كل منتج أحد هذه التقييمات الأربعة لتعرف بالضبط ما تتوقعه.",
      meter: "الحالة",
      items: {
        "Like New": "لا توجد علامات استخدام ظاهرة. صحة بطارية كاملة. لا يكاد يُميّز عن الجديد.",
        Excellent: "علامات استخدام طفيفة عند الفحص الدقيق. يعمل بكامل كفاءته وبطارية بحالة جيدة.",
        Good: "تآكل بسيط يتوافق مع الاستخدام العادي — خدوش أو علامات صغيرة. يعمل بكامل كفاءته.",
        Fair: "تآكل ملحوظ في المظهر لكنه يعمل بكامل كفاءته. خيار ممتاز من ناحية القيمة.",
      },
    },
    why: {
      title: "لماذا يشتري الناس منا",
      items: [
        "تقييمات صادقة للحالة",
        "أرقام حقيقية لصحة البطارية",
        "ضمان حتى 6 أشهر على الأجهزة والبرمجيات",
        "إجابات واضحة عبر واتساب",
        "احجز أي جهاز لمدة 24 ساعة",
      ],
      pickupDelivery: "استلام في الشارقة مع إمكانية التوصيل",
      pickupOnly: "استلام مجاني من متجرنا في الشارقة",
    },
    reviews: {
      title: "آراء عملائنا",
      items: [
        {
          quote: "اشترى iPhone يشبه الجديد تمامًا بنصف السعر. كانوا صريحين بشأن صحة البطارية قبل أن أسأل.",
          name: "Fatima R.",
          detail: "اشترى iPhone 14 Pro",
        },
        {
          quote: "تواصل سهل عبر واتساب واستلمت اللابتوب في نفس اليوم. كما وُصف تمامًا.",
          name: "James T.",
          detail: "اشترى MacBook Pro",
        },
      ],
    },
  },
} as const;

const STEP_ICONS: Icon[] = [TagIcon, SearchIcon, ClipboardIcon, StoreIcon];
const WHY_ICONS: Icon[] = [ClipboardIcon, BatteryIcon, ShieldCheckIcon, WhatsAppIcon, ClockIcon];

/** The hero picture: a laptop and a phone showing an inspection report, with floating badges. */
function HeroArt({ t }: { t: (typeof TEXT)[Locale]["art"] }) {
  return (
    <div className="relative mx-auto h-[330px] w-full max-w-[440px] sm:h-[400px]" aria-hidden="true">
      {/* The turning ring: a true circle, clipped to the picture, so its
          spinning box never pokes past a phone screen's edge. */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 aspect-square w-[min(100%_-_2rem,298px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-brand/25 motion-safe:animate-[spin_60s_linear_infinite] sm:w-[min(100%_-_2rem,368px)]" />
      </div>
      <div className="absolute inset-16 rounded-full bg-brand/10 blur-2xl" />

      {/* Laptop */}
      <div className="animate-float absolute start-0 top-16 w-[64%]" style={delay(900)}>
        <div className="rounded-t-xl border-[6px] border-b-0 border-ink bg-ink">
          <div className="aspect-[16/10] rounded-t-sm bg-gradient-to-br from-zinc-700 via-zinc-800 to-zinc-950 p-3">
            <div className="h-2 w-1/2 rounded-full bg-white/25" />
            <div className="mt-2 h-2 w-3/4 rounded-full bg-white/15" />
            <div className="mt-4 grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((n) => (
                <div key={n} className="aspect-square rounded-md bg-white/10" />
              ))}
            </div>
          </div>
        </div>
        <div className="-mx-[7%] h-3 rounded-b-xl bg-gradient-to-b from-zinc-300 to-zinc-400" />
      </div>

      {/* Phone with the inspection report */}
      <div className="animate-float absolute end-3 top-2 w-[46%] sm:end-6">
        <div className="rotate-[5deg] rounded-[1.9rem] border-[6px] border-ink bg-white p-3 shadow-2xl shadow-ink/25 rtl:-rotate-[5deg]">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-ink" />
          <p className="mt-3 text-[9px] font-bold uppercase tracking-[0.14em] text-faint">{t.report}</p>
          <div className="mt-2 rounded-lg bg-surface p-2">
            <div className="flex items-center justify-between text-[10px] font-semibold text-ink">
              <span className="flex items-center gap-1">
                <BatteryIcon className="h-3 w-3 text-emerald-600" />
                {t.battery}
              </span>
              <span dir="ltr">96%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
              <div className="animate-grow h-full w-[96%] rounded-full bg-emerald-500" />
            </div>
          </div>
          <ul className="mt-2 space-y-1.5">
            {t.checks.map((check, index) => (
              <li
                key={check}
                className="animate-rise flex items-center gap-1.5 text-[10px] font-medium text-ink-soft"
                style={delay(700 + index * 180)}
              >
                <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckIcon className="h-2.5 w-2.5" />
                </span>
                {check}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Floating badges */}
      <div
        className="animate-float absolute start-1 top-1 flex items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-lg ring-1 ring-line"
        style={delay(1600)}
      >
        <SparkleIcon className="h-4 w-4 text-brand" />
        <span className="text-xs font-semibold text-ink">{t.tested}</span>
      </div>
      <div
        className="animate-float absolute bottom-16 start-4 flex items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-lg ring-1 ring-line sm:bottom-20"
        style={delay(1200)}
      >
        <span className="text-[11px] text-muted">{t.grade}</span>
        <span className={`badge ${CONDITION_STYLES.Excellent}`}>{t.gradeValue}</span>
      </div>
      <div
        className="animate-float absolute bottom-2 end-2 flex items-center gap-2.5 rounded-2xl bg-ink px-3.5 py-2.5 text-white shadow-xl shadow-ink/30"
        style={delay(400)}
      >
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand">
          <ShieldCheckIcon className="h-4.5 w-4.5" />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-bold">{t.warranty}</span>
          <span className="block text-[11px] text-white/70">{t.warrantySub}</span>
        </span>
      </div>
    </div>
  );
}

export function AboutView({
  locale,
  deliveryEnabled,
  inStock,
}: {
  locale: Locale;
  deliveryEnabled: boolean;
  inStock: number;
}) {
  const t = TEXT[locale];
  const copy = dictionaries[locale] as unknown as Copy;
  const base = copy.base;

  const stats = [
    ...(inStock > 0 ? [{ prefix: "", value: String(inStock), unit: "", label: t.stats.inStock }] : []),
    { prefix: t.stats.warrantyPrefix, value: t.stats.warrantyValue, unit: t.stats.warrantyUnit, label: t.stats.warranty },
    { prefix: "", value: "4", unit: "", label: t.stats.grades },
    { prefix: "", value: t.stats.daysValue, unit: t.stats.daysUnit, label: t.stats.days },
  ];

  const whyItems: { label: string; icon: Icon }[] = [
    ...t.why.items.map((label, index) => ({ label, icon: WHY_ICONS[index] })),
    deliveryEnabled
      ? { label: t.why.pickupDelivery, icon: TruckIcon }
      : { label: t.why.pickupOnly, icon: StoreIcon },
  ];

  const grades = Object.keys(GRADE_LEVEL) as GradeKey[];

  return (
    <>
      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden">
        <div className="container-page relative grid grid-cols-1 items-center gap-10 py-10 sm:py-14 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="animate-rise flex items-center gap-1.5 text-[13px] text-muted">
              <MapPinIcon className="h-4 w-4 text-brand" />
              {t.eyebrow} · {copy.locale === "ar" ? "الشارقة" : SITE.city}
            </p>
            <h1
              className="animate-rise mt-3 max-w-xl text-4xl font-normal leading-[1.1] text-ink sm:text-[52px]"
              style={delay(120)}
            >
              {t.titleLead}{" "}
              <span className="font-extrabold text-brand">{t.titleAccent}</span>
            </h1>
            <p
              className="animate-rise mt-5 max-w-xl text-sm leading-relaxed text-muted sm:text-base"
              style={delay(240)}
            >
              {t.intro}
            </p>
            <div className="animate-rise mt-7 flex flex-wrap gap-3" style={delay(360)}>
              <Link href={`${base}/shop`} className="btn-cta group">
                {t.browse}
                <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
              </Link>
              <a href={whatsappLink(t.askMessage)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                <WhatsAppIcon className="h-[18px] w-[18px]" />
                {t.ask}
              </a>
            </div>
          </div>

          <div
            className="animate-rise rounded-2xl bg-surface bg-[radial-gradient(90%_80%_at_80%_10%,rgb(225_12_12/0.08),transparent_60%),radial-gradient(70%_60%_at_10%_100%,rgb(255_255_255/0.9),transparent_60%)] p-4 sm:p-8"
            style={delay(200)}
          >
            <HeroArt t={t.art} />
          </div>
        </div>
      </section>

      {/* ============ STATS ============ */}
      <section className="container-page relative z-10">
        <dl className={`grid gap-3 sm:gap-4 ${stats.length === 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-1 sm:grid-cols-3"}`}>
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className="animate-rise rounded-lg border border-rule bg-white p-5 transition-[translate,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-ink hover:shadow-[0_18px_36px_-22px_rgba(17,18,20,0.35)]"
              style={delay(450 + index * 110)}
            >
              <dt className="sr-only">{stat.label}</dt>
              <dd>
                {stat.prefix && <span className="me-1.5 text-sm font-semibold text-muted">{stat.prefix}</span>}
                <span className="text-3xl font-extrabold text-ink sm:text-4xl" dir="ltr">
                  {stat.value}
                </span>
                {stat.unit && <span className="ms-1.5 text-sm font-semibold text-brand">{stat.unit}</span>}
                <span className="mt-1 block text-xs leading-snug text-muted sm:text-sm">{stat.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ============ WARRANTY PROMISE ============ */}
      <section className="container-page pt-14 sm:pt-20">
        <div
          data-reveal
          className="relative overflow-hidden rounded-lg bg-bar bg-[radial-gradient(120%_90%_at_0%_0%,rgb(255_255_255/0.18),transparent_55%),radial-gradient(90%_80%_at_100%_100%,rgb(0_0_0/0.28),transparent_60%)] p-7 text-white sm:p-10"
        >
          <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-[auto_1fr] lg:gap-12">
            <div className="relative mx-auto grid h-36 w-36 place-items-center sm:h-44 sm:w-44" aria-hidden="true">
              <span className="absolute inset-0 rounded-full bg-white/20 motion-safe:animate-ping [animation-duration:2.6s]" />
              <span className="absolute inset-3 rounded-full bg-white/15" />
              <span className="relative grid h-24 w-24 place-items-center rounded-full bg-white text-brand shadow-2xl shadow-black/30 sm:h-28 sm:w-28">
                <ShieldCheckIcon className="h-12 w-12 sm:h-14 sm:w-14" />
              </span>
              <span className="absolute -bottom-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-brand shadow-lg" dir="ltr">
                {locale === "ar" ? "6 أشهر" : "6 months"}
              </span>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/75 rtl:tracking-normal">{t.promise.eyebrow}</p>
              <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">{t.promise.title}</h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">{t.promise.body}</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: ChipIcon, ...t.promise.hardware },
                  { icon: CodeIcon, ...t.promise.software },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-lg bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:bg-white/15"
                  >
                    <p className="flex items-center gap-2.5 text-sm font-semibold">
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10">
                        <item.icon className="h-4.5 w-4.5" />
                      </span>
                      {item.title}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-white/70 sm:text-sm">{item.body}</p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs text-white/70">{t.promise.note}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ============ HOW WE WORK ============ */}
      <section className="container-page py-14 sm:py-20">
        <SectionHeading title={t.process.title} subtitle={t.process.subtitle} />
        <div className="relative mt-10">
          <div
            data-reveal-grow
            className="absolute inset-x-[12%] top-7 hidden h-0.5 rounded-full bg-gradient-to-r from-brand/10 via-brand/50 to-brand/10 lg:block"
            aria-hidden="true"
          />
          <ol className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {t.process.steps.map((step, index) => {
              const StepIcon = STEP_ICONS[index];
              return (
                <li key={step.title} data-reveal style={stagger(index)} className="group text-center">
                  <span className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-line bg-white text-brand shadow-sm transition duration-300 group-hover:-translate-y-1 group-hover:border-brand group-hover:bg-brand group-hover:text-white group-hover:shadow-lg group-hover:shadow-brand/25">
                    <StepIcon className="h-6 w-6" />
                    <span className="absolute -end-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-ink text-[10px] font-bold text-white" dir="ltr">
                      {index + 1}
                    </span>
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-ink">{step.title}</h3>
                  <p className="mx-auto mt-1.5 max-w-[16rem] text-sm leading-relaxed text-muted">{step.body}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ============ GRADES ============ */}
      <section className="bg-surface py-14 sm:py-20">
        <div className="container-page">
          <SectionHeading title={t.grades.title} subtitle={t.grades.subtitle} />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {grades.map((grade, index) => (
              <div
                key={grade}
                data-reveal
                style={stagger(index)}
                className="rounded-lg border border-rule bg-white p-5 transition-[translate,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-ink hover:shadow-[0_18px_36px_-22px_rgba(17,18,20,0.35)]"
              >
                <span className={`rounded-sm px-1.5 py-0.5 text-[11px] font-extrabold uppercase ${CONDITION_STYLES[grade].replace(/ring-1 ring-\S+/g, "")}`}>
                  {copy.conditions[grade]}
                </span>
                <div className="mt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">{t.grades.meter}</p>
                  <div className="mt-1.5 grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <span
                        key={step}
                        className={`h-1.5 rounded-full ${step <= GRADE_LEVEL[grade] ? GRADE_BAR[grade] : "bg-line"}`}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-muted">{t.grades.items[grade]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ WHY US + REVIEWS ============ */}
      <section className="container-page py-14 sm:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <SectionHeading title={t.why.title} />
            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {whyItems.map((item, index) => (
                <li
                  key={item.label}
                  data-reveal
                  style={stagger(index % 2)}
                  className="group flex items-center gap-3 rounded-lg border border-rule bg-white p-4 transition duration-300 hover:-translate-y-0.5 hover:border-ink hover:shadow-[0_14px_30px_-20px_rgba(17,18,20,0.35)]"
                >
                  <IconTile icon={item.icon} />
                  <span className="text-sm font-medium text-ink">{item.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div data-reveal className="flex items-center justify-between gap-3">
              <h2 className="text-[26px] font-normal text-ink sm:text-[32px]">{t.reviews.title}</h2>
              <span className="flex gap-0.5 text-brand" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((n) => (
                  <StarIcon key={n} className="h-4 w-4" />
                ))}
              </span>
            </div>
            <div className="mt-7 space-y-3">
              {t.reviews.items.map((review, index) => (
                <figure
                  key={review.name}
                  data-reveal
                  style={stagger(index)}
                  className="rounded-lg border border-rule bg-white p-5 transition duration-300 hover:-translate-y-0.5 hover:border-ink hover:shadow-[0_14px_30px_-20px_rgba(17,18,20,0.35)]"
                >
                  <blockquote className="text-sm leading-relaxed text-ink-soft">“{review.quote}”</blockquote>
                  <figcaption className="mt-3 flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-brand/10 text-xs font-bold text-brand">
                      {review.name.charAt(0)}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-ink">{review.name}</span>
                      <span className="block text-[11px] text-faint">{review.detail}</span>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      <StoreMapSection locale={locale} />
    </>
  );
}
