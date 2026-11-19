/**
 * The return window the shop offers: a customer can ask to return a device
 * within `returnWindowDays` of collecting it or, if we deliver it, of
 * receiving it (Admin → Settings, default 7; 0 switches online return
 * requests off). Every public statement of the window (the Terms, the FAQ,
 * the product page and Google's product data) is built here from that one
 * number, so they cannot disagree with each other or with My account.
 *
 * What the shop promises beyond the number is only what the return flow in
 * My account already does: we arrange the return with the customer, and the
 * refund is issued once we have received and checked the device. No promise
 * about who pays for shipping or about "free" returns is made anywhere.
 */

export type ReturnLocale = "en" | "ar";

/** "7 days", "1 day"; in Arabic "7 أيام", "يوم واحد", "يومين", "12 يومًا". */
export function daysPhrase(days: number, locale: ReturnLocale): string {
  if (locale === "en") return `${days} day${days === 1 ? "" : "s"}`;
  if (days === 1) return "يوم واحد";
  if (days === 2) return "يومين";
  if (days >= 3 && days <= 10) return `${days} أيام`;
  return `${days} يومًا`;
}

/** The product page's one-line version. */
export function returnsLine(days: number, locale: ReturnLocale): string {
  return locale === "ar" ? `يمكنك إرجاعه خلال ${daysPhrase(days, "ar")}` : `Return it within ${daysPhrase(days, "en")}`;
}

/** The Terms paragraph about the window, or null while online returns are off. */
export function returnsTermsText(days: number, locale: ReturnLocale): string | null {
  if (!(days > 0)) return null;
  const d = daysPhrase(days, locale);
  return locale === "ar"
    ? `يمكنك طلب إرجاع الجهاز خلال ${d} من استلامه من المتجر، أو من وصوله إليك إذا قمنا بالتوصيل. ابدأ طلب الإرجاع من حسابك أو راسلنا عبر واتساب وسنرتب ذلك معك. يُرد المبلغ بعد أن نستلم الجهاز ونفحصه.`
    : `You can ask to return a device within ${d} of collecting it or, if we deliver it, of receiving it. Start a return request from My account or message us on WhatsApp, and we will arrange it with you. Refunds are issued once we have received and checked the device.`;
}

/** The FAQ answer. While online returns are off it falls back to the warranty-fault route and points to WhatsApp. */
export function returnsFaqAnswer(days: number, locale: ReturnLocale): string {
  if (days > 0) {
    const d = daysPhrase(days, locale);
    return locale === "ar"
      ? `نعم، يمكنك طلب إرجاع الجهاز خلال ${d} من استلامه، من حسابك أو عبر واتساب، وسنرتب ذلك معك. يُرد المبلغ بعد أن نستلم الجهاز ونفحصه، ويجب أن يعود بالحالة التي بيع بها. أما الأعطال المشمولة بالضمان فتُعالج وفق الضمان.`
      : `Yes. You can ask to return a device within ${d} of collecting it or receiving it, from My account or on WhatsApp. We'll arrange it with you, and refunds are issued once we've received and checked the device. The device needs to be in the condition it was sold in. Faults covered by the warranty are handled under the warranty.`;
  }
  return locale === "ar"
    ? "إذا ظهر بالجهاز عطل مشمول بالضمان خلال فترة الضمان، أحضره مع فاتورتك وسنقوم بإصلاحه أو استبداله، أو نرد لك المبلغ إذا تعذّر ذلك. وللاستفسار عن أي حالة أخرى راسلنا عبر واتساب."
    : "If a device develops a covered fault within the warranty period, bring it back with your invoice and we will repair or replace it, or refund you if neither is possible. For anything else, message us on WhatsApp.";
}

/**
 * Google's product data for the return window (schema.org MerchantReturnPolicy).
 * Only what is known is stated: the country, a finite window and its length.
 * Nothing is said about return fees or the return method. Left out entirely
 * while online returns are off.
 */
export function merchantReturnPolicy(days: number, policyUrl: string) {
  if (!(days > 0)) return undefined;
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "AE",
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: Math.round(days),
    merchantReturnLink: policyUrl,
  };
}
