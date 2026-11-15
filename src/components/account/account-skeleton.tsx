import { accountCopy } from "@/i18n/account-copy";

/**
 * Shown in My account while the next tab loads: the tabs stay put and the
 * page area answers the tap at once. A plain opacity pulse (cheap to animate
 * on phones), off for visitors who ask for reduced motion.
 */
export function AccountSkeleton({ locale }: { locale: "en" | "ar" }) {
  const block = "rounded-lg bg-surface ring-1 ring-line";
  return (
    <div role="status" className="space-y-5 motion-safe:animate-pulse">
      <span className="sr-only">{accountCopy(locale).loadingPage}</span>
      <div className="h-7 w-44 rounded-md bg-surface" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className={`h-[74px] ${block}`} />
        ))}
      </div>
      <div className={`h-44 ${block}`} />
      <div className={`h-32 ${block}`} />
    </div>
  );
}
