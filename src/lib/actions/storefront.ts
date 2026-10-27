"use server";

import { revalidatePath } from "next/cache";
import { linkCustomer } from "@/lib/customers";
import { prisma } from "@/lib/db";
import { FIELD_LIMITS, tooLongMessage } from "@/lib/form-limits";
import { withFreshReference } from "@/lib/order-reference";
import { minutesFromSeconds, rateLimit, requestIp } from "@/lib/rate-limit";

export type FormState = { ok: boolean; message: string } | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORM_LIMIT = 5;
const FORM_WINDOW_MS = 10 * 60 * 1000;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

async function formLimit(key: string): Promise<string | null> {
  const ip = await requestIp();
  const limit = await rateLimit(`form:${key}:${ip}`, FORM_LIMIT, FORM_WINDOW_MS);
  if (limit.allowed) return null;
  const wait = minutesFromSeconds(limit.retryAfterSeconds);
  return `Too many requests from this connection. Please try again in ${wait} minute${wait === 1 ? "" : "s"}.`;
}

export async function sendInquiry(_prev: FormState, formData: FormData): Promise<FormState> {
  const limited = await formLimit("inquiry");
  if (limited) return { ok: false, message: limited };

  const name = str(formData, "name");
  const email = str(formData, "email");
  const phone = str(formData, "phone");
  const subject = str(formData, "subject");
  const body = str(formData, "body");
  const productId = str(formData, "productId");

  if (!name) return { ok: false, message: "Please tell us your name." };
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Please enter a valid email address." };
  if (body.length < 10) return { ok: false, message: "Please add a little more detail to your message." };
  const tooLong = tooLongMessage([
    ["name", name, FIELD_LIMITS.name],
    ["email", email, FIELD_LIMITS.email],
    ["phone number", phone, FIELD_LIMITS.phone],
    ["subject", subject, FIELD_LIMITS.subject],
    ["message", body, FIELD_LIMITS.message],
  ]);
  if (tooLong) return { ok: false, message: tooLong };

  // Only link the enquiry to a product that actually exists.
  const product = productId
    ? await prisma.product.findUnique({ where: { id: productId }, select: { id: true } })
    : null;

  await prisma.message.create({
    data: { name, email, phone: phone || null, subject: subject || null, body, productId: product?.id ?? null },
  });

  revalidatePath("/admin/messages");
  return { ok: true, message: "Thanks — your message is in. We usually reply within a few hours." };
}

export async function submitTradeIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const limited = await formLimit("trade-in");
  if (limited) return { ok: false, message: limited };

  const name = str(formData, "name");
  const email = str(formData, "email");
  const phone = str(formData, "phone");
  const device = str(formData, "device");
  const condition = str(formData, "condition");
  const notes = str(formData, "notes");

  if (!name) return { ok: false, message: "Please tell us your name." };
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Please enter a valid email address." };
  if (!device) return { ok: false, message: "Please tell us which device you want to sell." };
  const tooLong = tooLongMessage([
    ["name", name, FIELD_LIMITS.name],
    ["email", email, FIELD_LIMITS.email],
    ["phone number", phone, FIELD_LIMITS.phone],
    ["device", device, FIELD_LIMITS.device],
    ["condition", condition, FIELD_LIMITS.condition],
    ["notes", notes, FIELD_LIMITS.notes],
  ]);
  if (tooLong) return { ok: false, message: tooLong };

  await prisma.message.create({
    data: {
      name,
      email,
      phone: phone || null,
      subject: `Trade-in request: ${device}`,
      body: [
        `Device: ${device}`,
        condition ? `Condition: ${condition}` : null,
        notes ? `Notes: ${notes}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
    },
  });

  revalidatePath("/admin/messages");
  return {
    ok: true,
    message: "Request received. We'll come back to you with a quote shortly.",
  };
}

export async function reserveProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  const limited = await formLimit("reservation");
  if (limited) return { ok: false, message: limited };

  const slug = str(formData, "slug");
  const customer = str(formData, "customer");
  const email = str(formData, "email");
  const phone = str(formData, "phone");
  const emirate = str(formData, "emirate");
  const notes = str(formData, "notes");

  if (!customer) return { ok: false, message: "Please tell us your name." };
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Please enter a valid email address." };
  if (!phone) return { ok: false, message: "We need a phone number to hold the device." };
  const tooLong = tooLongMessage([
    ["name", customer, FIELD_LIMITS.name],
    ["email", email, FIELD_LIMITS.email],
    ["phone number", phone, FIELD_LIMITS.phone],
    ["city or emirate", emirate, FIELD_LIMITS.emirate],
    ["notes", notes, FIELD_LIMITS.notes],
  ]);
  if (tooLong) return { ok: false, message: tooLong };

  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product) return { ok: false, message: "That device is no longer listed." };
  if (product.stock < 1) return { ok: false, message: "Sorry, this device is out of stock." };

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
    message: `Reserved. Your reference is ${reference} — we'll confirm by phone or WhatsApp shortly.`,
  };
}
