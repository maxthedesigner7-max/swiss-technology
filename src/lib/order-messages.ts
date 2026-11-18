import { ltr } from "@/lib/format";
import { MAPS_DIRECTIONS_URL, SITE } from "@/lib/site";

/**
 * Ready-to-send customer messages for an order, in English and Arabic.
 *
 * The admin panel is English, but the customer is not always — the shop
 * already sells in both languages, so every template exists in both. Staff
 * pick a template, edit the wording if they like, then send it over WhatsApp
 * or email.
 */

export type OrderMessageKind = "confirmation" | "ready" | "payment" | "update";
export type OrderMessageLocale = "en" | "ar";

export const ORDER_MESSAGE_KINDS: { key: OrderMessageKind; label: string }[] = [
  { key: "confirmation", label: "Order received" },
  { key: "ready", label: "Ready for collection" },
  { key: "payment", label: "Payment reminder" },
  { key: "update", label: "Status update" },
];

export const ORDER_MESSAGE_LABELS: Record<OrderMessageKind, Record<OrderMessageLocale, string>> = {
  confirmation: { en: "Order received", ar: "تم استلام الطلب" },
  ready: { en: "Ready for collection", ar: "جاهز للاستلام" },
  payment: { en: "Payment reminder", ar: "تذكير بالدفع" },
  update: { en: "Status update", ar: "تحديث على الطلب" },
};

export type OrderMessageData = {
  reference: string;
  customer: string;
  phone: string;
  email: string;
  items: { name: string; qty: number; price: number }[];
  total: number;
  fulfillment: string;
  address: string | null;
  emirate: string | null;
  status: string;
  paymentStatus: string;
  /** The customer's private order page (receipt + status) in each language. */
  receiptUrls?: Record<OrderMessageLocale, string>;
};

const AR_ORDER_STATUS: Record<string, string> = {
  pending: "قيد المراجعة",
  reserved: "محجوز",
  confirmed: "مؤكد",
  completed: "مكتمل",
  cancelled: "ملغى",
};

const AR_PAYMENT_STATUS: Record<string, string> = {
  unpaid: "غير مدفوع",
  "cod-pending": "الدفع عند الاستلام",
  paid: "مدفوع",
  "partially-refunded": "مُسترد جزئيًا",
  refunded: "مُسترد",
};

const EN_ORDER_STATUS: Record<string, string> = {
  pending: "being checked",
  reserved: "reserved for you",
  confirmed: "confirmed",
  completed: "completed",
  cancelled: "cancelled",
};

const EN_PAYMENT_STATUS: Record<string, string> = {
  unpaid: "unpaid",
  "cod-pending": "due on delivery",
  paid: "paid",
  "partially-refunded": "partly refunded",
  refunded: "refunded",
};

/** The number WhatsApp needs: country code, no spaces or symbols. */
export function waNumber(phone: string): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("971")) return digits;
  if (digits.startsWith("0")) return `971${digits.slice(1)}`;
  return digits;
}

export function customerWhatsAppLink(phone: string, message?: string): string {
  const number = waNumber(phone);
  const base = number ? `https://wa.me/${number}` : "https://wa.me";
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

function itemsLine(items: OrderMessageData["items"]): string {
  return items
    .map((item) => `• ${item.name} × ${item.qty}`)
    .join("\n");
}

function money(value: number): string {
  return value.toLocaleString("en-AE");
}

function deliveryPhrase(fulfillment: string, locale: OrderMessageLocale): string {
  const pickup = fulfillment === "pickup";
  if (locale === "ar") return pickup ? "الاستلام من المتجر" : "التوصيل";
  return pickup ? "collection" : "delivery";
}

/**
 * Where to find the order: the store and a directions link for a pickup, the
 * customer's own address for a delivery. (Pickup orders carry the store's city
 * as their emirate, so they can't be told apart by the address fields alone.)
 */
function addressLines(data: OrderMessageData, locale: OrderMessageLocale): string[] {
  if (data.fulfillment === "pickup") {
    const store = `${SITE.street}, ${SITE.city}`;
    return locale === "ar"
      ? [`عنوان المتجر: ${store}`, `الاتجاهات: ${MAPS_DIRECTIONS_URL}`]
      : [`Store address: ${store}`, `Directions: ${MAPS_DIRECTIONS_URL}`];
  }
  const address = [data.address, data.emirate].filter(Boolean).join(", ");
  return [locale === "ar" ? `عنوان التوصيل: ${address}` : `Delivery address: ${address}`];
}

function statusPhrase(data: OrderMessageData, locale: OrderMessageLocale): string {
  const order = locale === "ar" ? AR_ORDER_STATUS : EN_ORDER_STATUS;
  const payment = locale === "ar" ? AR_PAYMENT_STATUS : EN_PAYMENT_STATUS;
  const orderLabel = order[data.status] ?? data.status;
  const paymentLabel = payment[data.paymentStatus] ?? data.paymentStatus;
  return locale === "ar"
    ? `الحالة: ${orderLabel} · الدفع: ${paymentLabel}`
    : `Status: ${orderLabel} · Payment: ${paymentLabel}`;
}

function receiptLines(data: OrderMessageData, locale: OrderMessageLocale): string[] {
  const url = data.receiptUrls?.[locale];
  if (!url) return [];
  return ["", locale === "ar" ? `تتبع طلبك ونزّل الإيصال: ${url}` : `Track your order and download your receipt: ${url}`];
}

export function buildOrderMessage(
  kind: OrderMessageKind,
  locale: OrderMessageLocale,
  data: OrderMessageData,
): { subject: string; body: string } {
  const name = data.customer.split(" ")[0] || data.customer;
  const items = itemsLine(data.items);
  const total = money(data.total);

  if (locale === "ar") {
    switch (kind) {
      case "confirmation":
        return {
          subject: `طلبك ${data.reference} — Swiss Technology`,
          body: [
            `مرحبًا ${name}، شكرًا لطلبك من Swiss Technology! 🛒`,
            `رقم الطلب: ${data.reference}`,
            items,
            `الإجمالي: ${total} درهم`,
            "",
            `سنؤكد معك تفاصيل ${deliveryPhrase(data.fulfillment, "ar")} قريبًا. لأي سؤال راسلنا على واتساب: ${ltr(SITE.phone)}`,
            ...receiptLines(data, "ar"),
          ].join("\n"),
        };
      case "ready":
        return {
          subject: `جهازك جاهز — ${data.reference}`,
          body: [
            `مرحبًا ${name}، الجهاز في الطلب ${data.reference} جاهز لك.`,
            ...addressLines(data, "ar"),
            "",
            "نراك قريبًا! 🍎",
          ].join("\n"),
        };
      case "payment":
        return {
          subject: `تذكير بالدفع — ${data.reference}`,
          body: [
            `مرحبًا ${name}، تذكير لطيف بأن مبلغ ${total} درهم لطلبك ${data.reference} يُستحق عند التوصيل.`,
            "",
            "شكرًا لثقتك بنا 🙏",
          ].join("\n"),
        };
      default:
        return {
          subject: `تحديث على طلبك ${data.reference}`,
          body: [
            `مرحبًا ${name}، تحديث على طلبك ${data.reference}:`,
            statusPhrase(data, "ar"),
            `الإجمالي: ${total} درهم`,
            ...receiptLines(data, "ar"),
            "",
            "شكرًا لصبرك 🙏",
          ].join("\n"),
        };
    }
  }

  switch (kind) {
    case "confirmation":
      return {
        subject: `Your order ${data.reference} — Swiss Technology`,
        body: [
          `Hi ${name}, thanks for your order at Swiss Technology! 🛒`,
          `Order: ${data.reference}`,
          items,
          `Total: AED ${total}`,
          "",
          `We'll confirm the ${deliveryPhrase(data.fulfillment, "en")} details shortly. Any questions, WhatsApp us: ${ltr(SITE.phone)}`,
          ...receiptLines(data, "en"),
        ].join("\n"),
      };
    case "ready":
      return {
        subject: `Your device is ready — ${data.reference}`,
        body: [
          `Hi ${name}, the device on order ${data.reference} is ready for you.`,
          ...addressLines(data, "en"),
          "",
          "See you soon! 🍎",
        ].join("\n"),
      };
    case "payment":
      return {
        subject: `Payment reminder — ${data.reference}`,
        body: [
          `Hi ${name}, a friendly reminder that AED ${total} for order ${data.reference} is due on delivery.`,
          "",
          "Thanks for shopping with us 🙏",
        ].join("\n"),
      };
    default:
      return {
        subject: `Update on your order ${data.reference}`,
        body: [
          `Hi ${name}, an update on your order ${data.reference}:`,
          statusPhrase(data, "en"),
          `Total: AED ${total}`,
          ...receiptLines(data, "en"),
          "",
          "Thanks for your patience 🙏",
        ].join("\n"),
      };
  }
}
