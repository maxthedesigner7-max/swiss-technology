"use server";

import { revalidatePath } from "next/cache";
import { linkCustomer } from "@/lib/customers";
import { prisma } from "@/lib/db";
import { FIELD_LIMITS, tooLongMessage } from "@/lib/form-limits";
import { withFreshReference } from "@/lib/order-reference";
import { minutesFromSeconds, rateLimit, requestIp } from "@/lib/rate-limit";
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

  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product || product.status !== "active") return { ok: false, message: t.notListed };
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
