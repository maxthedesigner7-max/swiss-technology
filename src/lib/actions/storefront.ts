"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { getActiveSale, withSale } from "@/lib/banners";
import { looksLikeBot } from "@/lib/bot-check";
import { BULK_LIMITS, BULK_SUBJECT_PREFIX } from "@/lib/bulk-orders";
import { linkCustomer } from "@/lib/customers";
import { prisma } from "@/lib/db";
import { FIELD_LIMITS, tooLongMessage } from "@/lib/form-limits";
import { mailConfigured } from "@/lib/mailer";
import { sendOrQueueMail } from "@/lib/email-queue";
import { withFreshReference } from "@/lib/order-reference";
import { minutesFromSeconds, rateLimit, requestIp } from "@/lib/rate-limit";
import { getStoreSettings } from "@/lib/settings";
import { messageLocale, storefrontMessages, type StorefrontMessages } from "@/lib/storefront-messages";

export type FormState = { ok: boolean; message: string } | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORM_LIMIT = 5;
const FORM_WINDOW_MS = 10 * 60 * 1000;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function validPhone(phone: string): boolean {
  return phone.replace(/\D/g, "").length >= 7;
}

async function formLimit(key: string, t: StorefrontMessages): Promise<string | null> {
  const ip = await requestIp();
  const limit = await rateLimit(`form:${key}:${ip}`, FORM_LIMIT, FORM_WINDOW_MS);
  if (limit.allowed) return null;
  return t.tooManyRequests(minutesFromSeconds(limit.retryAfterSeconds));
}

export async function sendInquiry(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = storefrontMessages(messageLocale(formData.get("locale")));
  // A script filled the hidden field or sent it instantly: say thanks and save nothing.
  if (looksLikeBot(formData)) return { ok: true, message: t.inquirySent };
  const limited = await formLimit("inquiry", t);
  if (limited) return { ok: false, message: limited };

  const name = str(formData, "name");
  const email = str(formData, "email");
  const phone = str(formData, "phone");
  const subject = str(formData, "subject");
  const body = str(formData, "body");
  const productId = str(formData, "productId");

  if (!name) return { ok: false, message: t.nameRequired };
  // We reply on WhatsApp or by email, so one of the two is enough.
  if (!email && !phone) {
    return { ok: false, message: t.contactRequired };
  }
  if (phone && !validPhone(phone)) return { ok: false, message: t.phoneInvalid };
  if (email && !EMAIL_RE.test(email)) {
    return { ok: false, message: t.emailInvalid };
  }
  if (body.length < 10) return { ok: false, message: t.messageTooShort };
  const tooLong = tooLongMessage([
    [t.fields.name, name, FIELD_LIMITS.name],
    [t.fields.email, email, FIELD_LIMITS.email],
    [t.fields.phone, phone, FIELD_LIMITS.phone],
    [t.fields.subject, subject, FIELD_LIMITS.subject],
    [t.fields.message, body, FIELD_LIMITS.message],
  ], t.tooLong);
  if (tooLong) return { ok: false, message: tooLong };

  // Only link the enquiry to a product that actually exists.
  const product = productId
    ? await prisma.product.findUnique({ where: { id: productId }, select: { id: true } })
    : null;

  await prisma.message.create({
    data: { name, email, phone: phone || null, subject: subject || null, body, productId: product?.id ?? null },
  });

  revalidatePath("/admin/messages");
  return { ok: true, message: t.inquirySent };
}

export async function reserveProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = storefrontMessages(messageLocale(formData.get("locale")));
  if (looksLikeBot(formData)) return { ok: true, message: t.inquirySent };
  const limited = await formLimit("reservation", t);
  if (limited) return { ok: false, message: limited };

  const slug = str(formData, "slug");
  const customer = str(formData, "customer");
  const email = str(formData, "email");
  const phone = str(formData, "phone");
  const emirate = str(formData, "emirate");
  const notes = str(formData, "notes");

  // As at checkout, the mobile number is how we confirm; email is optional.
  if (!customer) return { ok: false, message: t.nameRequired };
  if (!phone) return { ok: false, message: t.reservePhoneRequired };
  if (!validPhone(phone)) return { ok: false, message: t.phoneInvalid };
  if (email && !EMAIL_RE.test(email)) {
    return { ok: false, message: t.emailInvalid };
  }
  const tooLong = tooLongMessage([
    [t.fields.name, customer, FIELD_LIMITS.name],
    [t.fields.email, email, FIELD_LIMITS.email],
    [t.fields.phone, phone, FIELD_LIMITS.phone],
    [t.fields.emirate, emirate, FIELD_LIMITS.emirate],
    [t.fields.notes, notes, FIELD_LIMITS.notes],
  ], t.tooLong);
  if (tooLong) return { ok: false, message: tooLong };

  const listing = await prisma.product.findUnique({ where: { slug } });
  if (!listing || listing.status !== "active") return { ok: false, message: t.notListed };
  // Reserved at the sale price while a store-wide sale runs.
  const product = withSale(listing, await getActiveSale());
  if (product.stock < 1) return { ok: false, message: t.reserveOutOfStock };

  const customerId = await linkCustomer(prisma, {
    name: customer,
    email,
    phone,
    emirate: emirate || null,
  });

  const { reference } = await withFreshReference((reference) => prisma.order.create({
    select: { reference: true },
    data: {
      reference,
      customerId,
      customer,
      email,
      phone,
      emirate: emirate || null,
      notes: notes || null,
      total: product.price,
      status: "reserved",
      items: {
        create: [
          { productId: product.id, name: product.name, price: product.price, costPrice: product.costPrice, qty: 1 },
        ],
      },
    },
  }));

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return {
    ok: true,
    message: t.reserved(reference),
  };
}

/**
 * A request for a quote on many units. Saved to the Messages inbox with a
 * "Bulk order" subject; the store is also emailed when outgoing mail is set up.
 */
export type BulkFormState = { ok: boolean; message: string; values?: Record<string, string> } | null;

export async function sendBulkRequest(_prev: BulkFormState, formData: FormData): Promise<BulkFormState> {
  const locale = messageLocale(formData.get("locale"));
  const t = storefrontMessages(locale);
  const values = Object.fromEntries(
    ["name", "company", "email", "phone", "products", "quantity", "budget", "neededBy", "deliverTo", "details"].map(
      (key) => [key, str(formData, key).slice(0, 4000)],
    ),
  );
  const fail = (message: string): BulkFormState => ({ ok: false, message, values });
  if (looksLikeBot(formData)) return { ok: true, message: t.bulkSent };
  const limited = await formLimit("bulk", t);
  if (limited) return fail(limited);

  const name = str(formData, "name");
  const company = str(formData, "company");
  const email = str(formData, "email");
  const phone = str(formData, "phone");
  const products = str(formData, "products");
  const quantity = Math.floor(Number(str(formData, "quantity")));
  const budget = str(formData, "budget");
  const neededBy = str(formData, "neededBy");
  const deliverTo = str(formData, "deliverTo");
  const details = str(formData, "details");

  if (!name) return fail(t.nameRequired);
  if (!phone) return fail(t.phoneRequired);
  if (!validPhone(phone)) return fail(t.phoneInvalid);
  if (email && !EMAIL_RE.test(email)) return fail(t.emailInvalid);
  if (products.length < 2) return fail(t.bulkProductsRequired);
  if (!Number.isFinite(quantity) || quantity < 2 || quantity > BULK_LIMITS.maxQuantity) {
    return fail(t.bulkQuantityInvalid);
  }
  const tooLong = tooLongMessage([
    [t.fields.name, name, FIELD_LIMITS.name],
    [t.bulkFields.company, company, BULK_LIMITS.company],
    [t.fields.email, email, FIELD_LIMITS.email],
    [t.fields.phone, phone, FIELD_LIMITS.phone],
    [t.bulkFields.products, products, BULK_LIMITS.products],
    [t.bulkFields.budget, budget, BULK_LIMITS.budget],
    [t.fields.emirate, deliverTo, FIELD_LIMITS.emirate],
    [t.bulkFields.details, details, BULK_LIMITS.details],
  ], t.tooLong);
  if (tooLong) return fail(tooLong);
  const neededByDate = /^\d{4}-\d{2}-\d{2}$/.test(neededBy) ? neededBy : "";

  const subject = `${BULK_SUBJECT_PREFIX} · ${quantity.toLocaleString("en-AE")} × ${products}`.slice(0, FIELD_LIMITS.subject);
  const body = [
    company && `Company: ${company}`,
    `Products: ${products}`,
    `Quantity: ${quantity.toLocaleString("en-AE")}`,
    budget && `Budget per unit: ${budget}`,
    neededByDate && `Needed by: ${neededByDate}`,
    deliverTo && `Deliver to: ${deliverTo}`,
    `Language: ${locale === "ar" ? "Arabic" : "English"}`,
    details && `\n${details}`,
  ]
    .filter(Boolean)
    .join("\n");

  await prisma.message.create({ data: { name, email, phone, subject, body } });
  revalidatePath("/admin/messages");

  if (mailConfigured()) {
    after(async () => {
      const settings = await getStoreSettings();
      await sendOrQueueMail({
        to: settings.email,
        subject: `New bulk request — ${quantity.toLocaleString("en-AE")} × ${products}`.slice(0, 200),
        text: [`From: ${name}`, `Phone: ${phone}`, ...(email ? [`Email: ${email}`] : []), "", body, "", "Reply from Admin → Messages."].join("\n"),
      });
    });
  }

  return { ok: true, message: t.bulkSent };
}
