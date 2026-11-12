import Link from "next/link";
import { BatteryIcon } from "@/components/icons";
import { dictionaries, type Copy, type Locale } from "@/i18n/copy";
import { CONDITION_STYLES } from "@/lib/site";
import { batteryPercent } from "@/lib/storefront";

/*
 * Product-page panels shared by the English and Arabic storefronts: what the
 * condition grade means and the battery-health meter. Server components; the
 * meter's fill animation is CSS (animate-grow) and honours reduced motion.
 */

/** The copy for a language, typed like useCopy() so both dictionaries read the same. */
function copyFor(locale: Locale): Copy {
  return dictionaries[locale] as unknown as Copy;
}

/** How far up the condition scale each grade sits (4 = best), for the little meters. */
const GRADE_LEVEL: Record<string, number> = { "Like New": 4, Excellent: 3, Good: 2, Fair: 1 };
const GRADE_FILL: Record<string, string> = {
  "Like New": "bg-emerald-500",
  Excellent: "bg-sky-500",
  Good: "bg-amber-500",
  Fair: "bg-orange-500",
};

function GradeScale({ condition }: { condition: string }) {
  const level = GRADE_LEVEL[condition] ?? 0;
  return (
    <div className="flex gap-1" aria-hidden="true">
      {[0, 1, 2, 3].map((step) => (
        <span
          key={step}
          className={`h-1.5 flex-1 rounded-full ${step < level ? (GRADE_FILL[condition] ?? "bg-ink") : "bg-line"}`}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Product page                                                        */
/* ------------------------------------------------------------------ */

/** What this listing's grade means, with the four-step scale and a link to the FAQ. */
export function ConditionNote({ locale, condition }: { locale: Locale; condition: string }) {
  const copy = copyFor(locale);
  const meaning = copy.grades[condition as keyof typeof copy.grades];
  if (!meaning) return null;

  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink">{copy.product.gradeTitle}</p>
        <span className={`badge ${CONDITION_STYLES[condition] ?? ""}`}>
          {copy.conditions[condition as keyof typeof copy.conditions] ?? condition}
        </span>
      </div>
      <div className="mt-3">
        <GradeScale condition={condition} />
      </div>
      <p className="mt-2.5 text-sm text-ink-soft">{meaning}</p>
      <Link href={`${copy.base}/faq`} className="mt-2 inline-block text-xs font-semibold text-brand hover:underline">
        {copy.product.gradeLink}
      </Link>
    </div>
  );
}

/** A battery-health bar for listings that state a percentage. */
export function BatteryMeter({ locale, battery }: { locale: Locale; battery: string | null }) {
  const percent = batteryPercent(battery);
  if (percent === null) return null;
  const copy = copyFor(locale).product;
  const tone = percent >= 90 ? "bg-emerald-500" : percent >= 80 ? "bg-amber-500" : "bg-orange-500";

  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 font-semibold text-ink">
          <BatteryIcon className="h-4 w-4 text-brand" />
          {copy.batteryHealth}
        </span>
        <span className="font-bold text-ink" dir="ltr">
          {percent}%
        </span>
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-surface"
        role="meter"
        aria-label={copy.batteryHealth}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={`animate-grow h-full rounded-full ${tone}`} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2.5 text-xs text-muted">{copy.batteryAsk}</p>
    </div>
  );
}
