import "server-only";

import { dictionaries, type Locale } from "@/i18n/copy";
import { formatAED, ltr } from "@/lib/format";
import type { StoreSettings } from "@/lib/store-config";
import { cityName } from "@/lib/site";

export type ReceiptEmailOrder = {
  reference: string;
  customer: string;
  email: string;
  phone: string;
  emirate: string | null;
  address: string | null;
  fulfillment: string;
  paymentMethod: string;
  subtotal: number;
  deliveryFee: number;
  discountCode: string | null;
  discountAmount: number;
  total: number;
  items: { name: string; qty: number; price: number }[];
};

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const EMAIL_COPY = {
  en: {
    subject: (reference: string) => `Your order ${reference} — receipt`,
    greeting: (name: string) => `Hi ${name},`,
    intro: "Thanks for your order. We'll confirm it by phone or WhatsApp shortly. Your receipt is below.",
    button: "View order status & download receipt",
    linkHint: "This link always shows the latest status of your order. Keep this email to find it again.",
  },
  ar: {
    subject: (reference: string) => `إيصال طلبك ${reference}`,
    greeting: (name: string) => `مرحبًا ${name}،`,
    intro: "شكرًا لطلبك. سنتواصل معك عبر الهاتف أو واتساب قريبًا لتأكيده. تجد إيصالك أدناه.",
    button: "عرض حالة الطلب وتنزيل الإيصال",
    linkHint: "هذا الرابط يعرض دائمًا آخر حالة لطلبك. احتفظ بهذه الرسالة للرجوع إليه.",
  },
} as const;

/** The receipt email sent right after checkout, in the language the customer ordered in. */
export function receiptEmail(
  order: ReceiptEmailOrder,
  receiptUrl: string,
  settings: StoreSettings,
  locale: Locale,
): { subject: string; html: string; text: string } {
  const copy = dictionaries[locale];
  const m = EMAIL_COPY[locale];
  const rtl = locale === "ar";
  const align = rtl ? "right" : "left";
  const opposite = rtl ? "left" : "right";
  const paymentMethods = copy.receipt.paymentMethods as Record<string, string>;
  const firstName = order.customer.split(" ")[0] || order.customer;
  const where =
    order.fulfillment === "pickup"
      ? `${settings.storeName}, ${settings.street}, ${cityName(settings.city, locale)}`
      : `${order.address ?? ""}${order.emirate ? `, ${order.emirate}` : ""}`;

  const totals: [string, string][] = [[copy.checkout.subtotal, formatAED(order.subtotal)]];
  if (order.fulfillment !== "pickup") {
    totals.push([copy.checkout.delivery, order.deliveryFee === 0 ? copy.checkout.free : formatAED(order.deliveryFee)]);
  }
  if (order.discountAmount > 0) {
    totals.push([
      `${copy.checkout.discount}${order.discountCode ? ` (${order.discountCode})` : ""}`,
      `−${formatAED(order.discountAmount)}`,
    ]);
  }

  const itemRows = order.items
    .map(
      (item) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #eee;text-align:${align}">${esc(item.name)}${item.qty > 1 ? ` × ${item.qty}` : ""}</td>
        <td style="padding:10px 0;border-bottom:1px solid #eee;text-align:${opposite};white-space:nowrap;font-weight:600">${esc(formatAED(item.price * item.qty))}</td>
      </tr>`,
    )
    .join("");
  const totalRows = totals
    .map(
      ([label, value]) => `<tr>
        <td style="padding:4px 0;color:#666;text-align:${align}">${esc(label)}</td>
        <td style="padding:4px 0;text-align:${opposite};white-space:nowrap">${esc(value)}</td>
      </tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="${locale}" dir="${rtl ? "rtl" : "ltr"}">
<body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#111214">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden" dir="${rtl ? "rtl" : "ltr"}">
        <tr><td style="height:4px;background:#f10e0e"></td></tr>
        <tr><td style="padding:24px 24px 8px;text-align:${align}">
          <p style="margin:0;font-size:13px;font-weight:700;letter-spacing:.04em;color:#f10e0e">${esc(settings.storeName)}</p>
          <h1 style="margin:12px 0 4px;font-size:22px">${esc(copy.receipt.title)}</h1>
          <p style="margin:0;font-family:monospace;font-size:15px;font-weight:700" dir="ltr">${esc(order.reference)}</p>
        </td></tr>
        <tr><td style="padding:12px 24px;text-align:${align};font-size:14px;line-height:1.6">
          <p style="margin:0 0 8px">${esc(m.greeting(firstName))}</p>
          <p style="margin:0">${esc(m.intro)}</p>
        </td></tr>
        <tr><td style="padding:8px 24px" align="center">
          <a href="${esc(receiptUrl)}" style="display:inline-block;background:#f10e0e;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 20px;border-radius:999px">${esc(m.button)}</a>
          <p style="margin:8px 0 0;font-size:12px;color:#888">${esc(m.linkHint)}</p>
        </td></tr>
        <tr><td style="padding:16px 24px 0">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">
            ${itemRows}
            ${totalRows}
            <tr>
              <td style="padding:10px 0 0;border-top:2px solid #111214;font-weight:700;text-align:${align}">${esc(copy.checkout.total)}</td>
              <td style="padding:10px 0 0;border-top:2px solid #111214;font-weight:700;text-align:${opposite};white-space:nowrap">${esc(formatAED(order.total))}</td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="padding:20px 24px;text-align:${align};font-size:13px;line-height:1.6;color:#444">
          <p style="margin:0"><strong>${esc(order.fulfillment === "pickup" ? copy.checkout.pickup : copy.checkout.deliveryAddress)}:</strong> ${esc(where)}</p>
          <p style="margin:4px 0 0"><strong>${esc(copy.receipt.payment)}:</strong> ${esc(paymentMethods[order.paymentMethod] ?? order.paymentMethod)}</p>
        </td></tr>
        <tr><td style="padding:16px 24px 24px;border-top:1px solid #eee;text-align:${align};font-size:12px;line-height:1.6;color:#888">
          ${esc(copy.receipt.questions.replace("{phone}", ltr(settings.phone)).replace("{reference}", ltr(order.reference)))}<br>
          ${esc(settings.street)}, ${esc(cityName(settings.city, locale))}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    m.greeting(firstName),
    "",
    m.intro,
    "",
    `${copy.receipt.title}: ${order.reference}`,
    ...order.items.map((item) => `- ${item.name}${item.qty > 1 ? ` × ${item.qty}` : ""}: ${formatAED(item.price * item.qty)}`),
    ...totals.map(([label, value]) => `${label}: ${value}`),
    `${copy.checkout.total}: ${formatAED(order.total)}`,
    "",
    `${m.button}: ${receiptUrl}`,
    "",
    copy.receipt.questions.replace("{phone}", ltr(settings.phone)).replace("{reference}", ltr(order.reference)),
  ].join("\n");

  return { subject: m.subject(order.reference), html, text };
}
