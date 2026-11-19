"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { accountCopy, type AccountCopy } from "@/i18n/account-copy";
import { accountOrderDetail, ADDRESS_MAX, syncDefaultAddress } from "@/lib/account";
import { logActivity } from "@/lib/activity";
import { getActiveSale, salePrice } from "@/lib/banners";
import {
  accountBase,
  accountConflict,
  authenticateCustomer,
  consumeResetToken,
  createCustomerSession,
  createPasswordResetToken,
  customerForResetToken,
  destroyCustomerSession,
  endCustomerSessionByHandle,
  endCustomerSessions,
  findAccountByEmail,
  getCustomer,
  hashPassword,
  loginPath,
  normalizeEmail,
  PASSWORD_MAX,
  PASSWORD_MIN,
  passwordMatches,
  safeNext,
  type AccountLocale,
} from "@/lib/customer-auth";
import { phoneKey } from "@/lib/customers";
import { prisma } from "@/lib/db";
import { looksLikeBot } from "@/lib/bot-check";
import { FIELD_LIMITS, tooLongMessage } from "@/lib/form-limits";
import { mailConfigured } from "@/lib/mailer";
import { sendOrQueueMail } from "@/lib/email-queue";
import { referenceCandidates } from "@/lib/order-reference";
import { applyOrderStatus, ORDER_STATUS_INCLUDE } from "@/lib/order-status";
import { clearRateLimit, minutesFromSeconds, rateLimit, requestIp } from "@/lib/rate-limit";
import { absoluteUrl } from "@/lib/receipt";
import { getStoreSettings } from "@/lib/settings";
import { ORDER_OPEN_STATUSES, RETURN_REASONS } from "@/lib/site";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WISHLIST_MAX = 200;

export type AccountFormState = {
  error?: string;
  success?: string;
  values?: Record<string, string>;
} | null;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function localeOf(formData: FormData): AccountLocale {
  return formData.get("locale") === "ar" ? "ar" : "en";
}

function passwordProblem(password: string, m: AccountCopy["msg"]): string | null {
  if (password.length < PASSWORD_MIN) return m.passwordShort;
  if (password.length > PASSWORD_MAX) return m.passwordLong;
  return null;
}

/** Re-renders every storefront page so the header picks up the signed-in state. */
function refreshStorefront() {
  revalidatePath("/", "layout");
}

// ── Sign up ─────────────────────────────────────────────────────────────────

export async function registerAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const locale = localeOf(formData);
  const m = accountCopy(locale).msg;
  const name = str(formData, "name");
  const phone = str(formData, "phone");
  const email = normalizeEmail(str(formData, "email"));
  const password = String(formData.get("password") ?? "");
  const marketingConsent = formData.get("marketingConsent") === "on";
  const values = { name, phone, email };
  const fail = (error: string): AccountFormState => ({ error, values });

  // A script filled the hidden field or sent the form instantly: no account, and a plain "try later".
  if (looksLikeBot(formData)) return fail(m.tooMany(5));
  if (name.length < 2) return fail(m.nameRequired);
  if (!phone) return fail(m.phoneRequired);
  if (phoneKey(phone).length < 7 || phone.replace(/\D/g, "").length > 15) return fail(m.phoneInvalid);
  if (!email) return fail(m.emailRequired);
  if (!EMAIL_RE.test(email)) return fail(m.emailInvalid);
  const tooLong = tooLongMessage(
    [
      [m.fields.name, name, FIELD_LIMITS.name],
      [m.fields.email, email, FIELD_LIMITS.email],
      [m.fields.phone, phone, FIELD_LIMITS.phone],
    ],
    m.tooLong,
  );
  if (tooLong) return fail(tooLong);
  const weak = passwordProblem(password, m);
  if (weak) return fail(weak);

  const ip = await requestIp();
  const limit = await rateLimit(`register:${ip}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) return fail(m.tooMany(minutesFromSeconds(limit.retryAfterSeconds)));

  const conflict = await accountConflict(email, phone);
  if (conflict === "phone") return fail(m.phoneTaken);
  if (conflict === "email") return fail(m.emailTaken);

  const key = phoneKey(phone);
  const now = new Date();
  const account = {
    name,
    email,
    phone,
    phoneKey: key,
    passwordHash: hashPassword(password),
    accountCreatedAt: now,
    lastLoginAt: now,
  };

  // A shopper who bought as a guest already has a staff-side profile: turn it
  // into their account so staff keep one record per person. Its saved address
  // is cleared — without SMS verification we can't be sure the new account
  // holder is the same person, so nothing from the old profile is shown to
  // them. Earlier guest orders stay staff-only until claimed with their
  // reference (Orders → "Missing an order?").
  const guest =
    (await prisma.customer.findFirst({ where: { phoneKey: key, passwordHash: null }, orderBy: { createdAt: "asc" } })) ??
    (await prisma.customer.findFirst({ where: { email, passwordHash: null }, orderBy: { createdAt: "asc" } }));

  const customer = guest
    ? await prisma.customer.update({
        where: { id: guest.id },
        data: { ...account, emirate: null, address: null, marketingConsent: marketingConsent || guest.marketingConsent },
      })
    : await prisma.customer.create({ data: { ...account, marketingConsent } });

  await logActivity({
    actor: { name, email },
    action: "customer.registered",
    entityType: "customer",
    entityId: customer.id,
    summary: `Online account created — ${name}${guest ? " (existing customer profile)" : ""}`,
  }).catch(() => undefined);

  await createCustomerSession(customer.id);
  refreshStorefront();
  redirect(safeNext(formData.get("next"), locale));
}

// ── Sign in / out ───────────────────────────────────────────────────────────

export async function loginAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const locale = localeOf(formData);
  const m = accountCopy(locale).msg;
  const identifier = str(formData, "identifier").slice(0, 254);
  const password = String(formData.get("password") ?? "");
  const fail = (error: string): AccountFormState => ({ error, values: { identifier } });

  if (!identifier || !password) return fail(m.loginMissing);

  const ip = await requestIp();
  const who = identifier.includes("@") ? normalizeEmail(identifier) : phoneKey(identifier);
  const accountKey = `customer-login:${who}:${ip}`;
  const attempt = await rateLimit(accountKey, 5, 15 * 60 * 1000);
  const flood = await rateLimit(`customer-login-ip:${ip}`, 30, 15 * 60 * 1000);
  if (!attempt.allowed || !flood.allowed) {
    return fail(m.tooMany(minutesFromSeconds(Math.max(attempt.retryAfterSeconds, flood.retryAfterSeconds))));
  }

  const customer = await authenticateCustomer(identifier, password);
  if (!customer) return fail(m.loginFailed);

  await clearRateLimit(accountKey);
  await createCustomerSession(customer.id);
  refreshStorefront();
  redirect(safeNext(formData.get("next"), locale));
}

export async function logoutAction(formData: FormData): Promise<void> {
  const locale = localeOf(formData);
  await destroyCustomerSession();
  refreshStorefront();
  redirect(locale === "ar" ? "/ar" : "/");
}

// ── Profile ─────────────────────────────────────────────────────────────────

async function signedInOrRedirect(locale: AccountLocale) {
  const customer = await getCustomer();
  if (!customer) redirect(loginPath(locale, accountBase(locale)));
  return customer;
}

export async function updateProfileAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const locale = localeOf(formData);
  const m = accountCopy(locale).msg;
  const customer = await signedInOrRedirect(locale);

  // Addresses are kept in the address book (My account → Addresses).
  const name = str(formData, "name");
  const phone = str(formData, "phone");
  const email = normalizeEmail(str(formData, "email"));
  const marketingConsent = formData.get("marketingConsent") === "on";
  const values = { name, phone, email };
  const fail = (error: string): AccountFormState => ({ error, values });

  if (name.length < 2) return fail(m.nameRequired);
  if (!phone) return fail(m.phoneRequired);
  if (phoneKey(phone).length < 7 || phone.replace(/\D/g, "").length > 15) return fail(m.phoneInvalid);
  if (!email) return fail(m.emailRequired);
  if (!EMAIL_RE.test(email)) return fail(m.emailInvalid);
  const tooLong = tooLongMessage(
    [
      [m.fields.name, name, FIELD_LIMITS.name],
      [m.fields.email, email, FIELD_LIMITS.email],
      [m.fields.phone, phone, FIELD_LIMITS.phone],
    ],
    m.tooLong,
  );
  if (tooLong) return fail(tooLong);

  const conflict = await accountConflict(email, phone, customer.id);
  if (conflict === "phone") return fail(m.phoneTaken);
  if (conflict === "email") return fail(m.emailTaken);

  await prisma.customer.update({
    where: { id: customer.id },
    data: {
      name,
      phone,
      phoneKey: phoneKey(phone),
      email,
      marketingConsent,
    },
  });

  revalidatePath(accountBase(locale), "layout");
  return { success: m.detailsSaved, values };
}

export async function changePasswordAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const locale = localeOf(formData);
  const m = accountCopy(locale).msg;
  const customer = await signedInOrRedirect(locale);

  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  const ip = await requestIp();
  const limit = await rateLimit(`customer-password:${customer.id}:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) return { error: m.tooMany(minutesFromSeconds(limit.retryAfterSeconds)) };

  if (!(await passwordMatches(customer.id, current))) return { error: m.currentWrong };
  const weak = passwordProblem(next, m);
  if (weak) return { error: weak };
  if (next !== confirm) return { error: m.passwordsDiffer };

  await prisma.customer.update({ where: { id: customer.id }, data: { passwordHash: hashPassword(next) } });
  await endCustomerSessions(customer.id, { keepCurrent: true });
  await prisma.customerPasswordReset.deleteMany({ where: { customerId: customer.id } });
  return { success: m.passwordChanged };
}

// ── Forgotten password ─────────────────────────────────────────────────────

export async function requestPasswordResetAction(
  _prev: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const locale = localeOf(formData);
  const m = accountCopy(locale).msg;
  const email = normalizeEmail(str(formData, "email"));
  const values = { email };

  if (!email) return { error: m.emailRequired, values };
  if (!EMAIL_RE.test(email) || email.length > FIELD_LIMITS.email) return { error: m.emailInvalid, values };
  if (!mailConfigured()) return { error: m.resetNoMail, values };

  const ip = await requestIp();
  const byIp = await rateLimit(`customer-reset-ip:${ip}`, 10, 60 * 60 * 1000);
  const byEmail = await rateLimit(`customer-reset:${email}`, 3, 60 * 60 * 1000);
  if (!byIp.allowed || !byEmail.allowed) {
    return { error: m.tooMany(minutesFromSeconds(Math.max(byIp.retryAfterSeconds, byEmail.retryAfterSeconds))), values };
  }

  const account = await findAccountByEmail(email);
  if (account) {
    const token = await createPasswordResetToken(account.id);
    const link = absoluteUrl(`${accountBase(locale)}/reset?token=${encodeURIComponent(token)}`);
    // Sent after the response, so its timing doesn't reveal whether the account exists.
    after(async () => {
      await sendOrQueueMail({ to: account.email, ...resetEmail(account.name, link, locale) });
    });
  }
  // Same answer either way: this form must not reveal who has an account.
  return { success: m.resetSent, values };
}

function resetEmail(name: string, link: string, locale: AccountLocale) {
  const firstName = name.split(" ")[0] || name;
  if (locale === "ar") {
    const text = `مرحبًا ${firstName}،\n\nلاختيار كلمة مرور جديدة لحسابك في Swiss Technology افتح الرابط التالي (صالح لمدة ساعة):\n${link}\n\nإذا لم تطلب ذلك، تجاهل هذه الرسالة وستبقى كلمة مرورك كما هي.`;
    return {
      subject: "استعادة كلمة المرور — Swiss Technology",
      text,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111">
<p>مرحبًا ${escapeHtml(firstName)}،</p><p>لاختيار كلمة مرور جديدة لحسابك في Swiss Technology اضغط على الزر أدناه. الرابط صالح لمدة ساعة.</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#e30613;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:bold">اختيار كلمة مرور جديدة</a></p>
<p style="color:#666;font-size:13px">إذا لم تطلب ذلك، تجاهل هذه الرسالة وستبقى كلمة مرورك كما هي.</p></div>`,
    };
  }
  const text = `Hi ${firstName},\n\nTo choose a new password for your Swiss Technology account, open this link (it works for one hour):\n${link}\n\nIf you didn't ask for this, ignore this email — your password stays the same.`;
  return {
    subject: "Reset your password — Swiss Technology",
    text,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111">
<p>Hi ${escapeHtml(firstName)},</p><p>To choose a new password for your Swiss Technology account, use the button below. The link works for one hour.</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#e30613;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:bold">Choose a new password</a></p>
<p style="color:#666;font-size:13px">If you didn't ask for this, ignore this email — your password stays the same.</p></div>`,
  };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

export async function resetPasswordAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const locale = localeOf(formData);
  const m = accountCopy(locale).msg;
  const token = str(formData, "token");
  const password = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  const customerId = await customerForResetToken(token);
  if (!customerId) return { error: m.resetInvalid };
  const weak = passwordProblem(password, m);
  if (weak) return { error: weak };
  if (password !== confirm) return { error: m.passwordsDiffer };

  await consumeResetToken(token);
  await prisma.customer.update({
    where: { id: customerId },
    data: { passwordHash: hashPassword(password), lastLoginAt: new Date() },
  });
  await endCustomerSessions(customerId);
  await createCustomerSession(customerId);
  refreshStorefront();
  redirect(accountBase(locale));
}

// ── Add a past order ───────────────────────────────────────────────────────

/**
 * Adds a guest order to the signed-in account. The proof is the same as the
 * Track order page asks for — the reference plus the mobile number on the
 * order — so this reveals nothing that page doesn't already.
 */
export async function claimOrderAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const locale = localeOf(formData);
  const m = accountCopy(locale).msg;
  const customer = await signedInOrRedirect(locale);
  const reference = str(formData, "reference").slice(0, 40);
  const phone = str(formData, "phone").slice(0, 40);
  const values = { reference, phone };

  if (!reference || !phone) return { error: m.claimMissing, values };

  const ip = await requestIp();
  const limit = await rateLimit(`claim:${customer.id}:${ip}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) return { error: m.tooMany(minutesFromSeconds(limit.retryAfterSeconds)), values };

  const key = phoneKey(phone);
  const candidates = referenceCandidates(reference);
  const orders =
    candidates.length > 0 && key.length >= 7
      ? await prisma.order.findMany({
          where: { reference: { in: candidates } },
          select: { id: true, reference: true, phone: true, customerId: true, inAccount: true, buyer: { select: { passwordHash: true } } },
        })
      : [];
  const order = orders.find((entry) => phoneKey(entry.phone) === key);
  if (!order) return { error: m.claimNotFound, values };
  if (order.customerId === customer.id && order.inAccount) return { error: m.claimAlready, values };
  if (order.inAccount && order.customerId && order.buyer?.passwordHash) return { error: m.claimOtherAccount, values };

  await prisma.order.update({ where: { id: order.id }, data: { customerId: customer.id, inAccount: true } });
  await logActivity({
    actor: { name: customer.name, email: customer.email },
    action: "order.claimed",
    entityType: "order",
    entityId: order.id,
    orderId: order.id,
    summary: `Added to ${customer.name}'s online account by the customer`,
  }).catch(() => undefined);

  revalidatePath(accountBase(locale), "layout");
  return { success: m.claimAdded(order.reference) };
}

// ── Wishlist sync ──────────────────────────────────────────────────────────

const PRICE_SELECT = { id: true, price: true, stock: true } as const;

/** The price the shopper sees right now (the sale price while a store-wide sale runs). */
function shownPrice(product: { price: number; stock: number }, sale: { percent: number } | null): number {
  return sale && product.stock > 0 ? salePrice(product.price, sale.percent) : product.price;
}

function cleanSlugs(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.filter((slug): slug is string => typeof slug === "string" && slug.length > 0 && slug.length <= 200))].slice(
    0,
    WISHLIST_MAX,
  );
}

async function accountWishlist(customerId: string): Promise<string[]> {
  const items = await prisma.wishlistItem.findMany({
    where: { customerId },
    orderBy: { createdAt: "asc" },
    select: { product: { select: { slug: true } } },
  });
  return items.map((item) => item.product.slug);
}

/**
 * The signed-in shopper's wishlist, after first adding `localSlugs` to it when
 * `merge` is set (devices saved before signing in). Null when signed out.
 */
export async function syncWishlist(localSlugs: unknown, merge: boolean): Promise<string[] | null> {
  const customer = await getCustomer();
  if (!customer) return null;

  const slugs = merge ? cleanSlugs(localSlugs) : [];
  if (slugs.length > 0) {
    const [products, existing, sale] = await Promise.all([
      prisma.product.findMany({ where: { slug: { in: slugs } }, select: PRICE_SELECT }),
      prisma.wishlistItem.findMany({ where: { customerId: customer.id }, select: { productId: true } }),
      getActiveSale(),
    ]);
    const have = new Set(existing.map((item) => item.productId));
    const room = Math.max(0, WISHLIST_MAX - have.size);
    const fresh = products.filter((product) => !have.has(product.id)).slice(0, room);
    if (fresh.length > 0) {
      await prisma.wishlistItem.createMany({
        data: fresh.map((product) => ({
          customerId: customer.id,
          productId: product.id,
          savedPrice: shownPrice(product, sale),
        })),
      });
    }
  }
  return accountWishlist(customer.id);
}

/** Saves or removes one device on the signed-in shopper's wishlist. */
export async function setWishlistItem(slug: unknown, saved: boolean): Promise<boolean> {
  const customer = await getCustomer();
  if (!customer || typeof slug !== "string" || !slug || slug.length > 200) return false;
  const product = await prisma.product.findUnique({ where: { slug }, select: PRICE_SELECT });
  if (!product) return false;

  const where = { customerId_productId: { customerId: customer.id, productId: product.id } };
  if (saved) {
    const count = await prisma.wishlistItem.count({ where: { customerId: customer.id } });
    if (count >= WISHLIST_MAX) return false;
    const savedPrice = shownPrice(product, await getActiveSale());
    await prisma.wishlistItem.upsert({
      where,
      create: { customerId: customer.id, productId: product.id, savedPrice },
      update: {},
    });
  } else {
    await prisma.wishlistItem.deleteMany({ where: { customerId: customer.id, productId: product.id } });
  }
  return true;
}

/** Empties the signed-in shopper's wishlist. */
export async function clearWishlist(): Promise<void> {
  const customer = await getCustomer();
  if (customer) await prisma.wishlistItem.deleteMany({ where: { customerId: customer.id } });
}

// ── Cancel an order ────────────────────────────────────────────────────────

const PAID_STATUSES = ["paid", "partially-refunded", "refunded"];

function refreshOrderPages(locale: AccountLocale) {
  revalidatePath(accountBase(locale), "layout");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/inventory");
  revalidatePath("/shop");
}

/**
 * Cancels the shopper's own order while the store hasn't confirmed it yet
 * (still open, nothing packed, nothing paid). Held stock and any coupon use
 * are released exactly as when staff cancel.
 */
export async function cancelOrderAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const locale = localeOf(formData);
  const m = accountCopy(locale).msg;
  const customer = await signedInOrRedirect(locale);
  const reference = str(formData, "reference").slice(0, 40);

  const order = reference
    ? await prisma.order.findFirst({
        where: { reference, customerId: customer.id, inAccount: true },
        include: ORDER_STATUS_INCLUDE,
      })
    : null;
  if (!order) return { error: m.orderNotFound };
  if (order.status === "cancelled") return { success: m.orderCancelled(order.reference) };

  const stillOpen = { fulfilmentStatus: "unfulfilled", paymentStatus: { notIn: PAID_STATUSES } };
  const open =
    (ORDER_OPEN_STATUSES as readonly string[]).includes(order.status) &&
    order.fulfilmentStatus === stillOpen.fulfilmentStatus &&
    !PAID_STATUSES.includes(order.paymentStatus);
  if (!open) return { error: m.cancelTooLate };

  const actor = { name: customer.name, email: customer.email };
  // The guard re-checks "nothing packed or paid" inside the transaction, in
  // case staff changed the order since it was read.
  const changed = await applyOrderStatus(order, "cancelled", actor, stillOpen);
  if (!changed) return { error: m.cancelTooLate };

  await logActivity({
    actor,
    action: "order.status",
    entityType: "order",
    entityId: order.id,
    orderId: order.id,
    summary: `Cancelled by the customer from My account (was ${order.status})`,
  }).catch(() => undefined);

  refreshOrderPages(locale);
  return { success: m.orderCancelled(order.reference) };
}

// ── Ask for a return ───────────────────────────────────────────────────────

const RETURN_NOTES_MIN = 10;

/**
 * Records a return request from My account. It lands with the store as a
 * "requested" return (Admin → Orders → Returns awaiting inspection); staff
 * receive, refund or reject it as with any other return.
 */
export async function requestReturnAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const locale = localeOf(formData);
  const m = accountCopy(locale).msg;
  const customer = await signedInOrRedirect(locale);
  const reference = str(formData, "reference").slice(0, 40);
  const rawReason = str(formData, "reason");
  const notes = str(formData, "notes").slice(0, FIELD_LIMITS.notes);
  const values = { reason: rawReason, notes };

  const ip = await requestIp();
  const limit = await rateLimit(`return:${customer.id}:${ip}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) return { error: m.tooMany(minutesFromSeconds(limit.retryAfterSeconds)), values };

  const settings = await getStoreSettings();
  const order = await accountOrderDetail(customer.id, reference, locale, settings.returnWindowDays);
  if (!order) return { error: m.orderNotFound, values };
  if (!order.canRequestReturn) return { error: m.returnClosed, values };

  const picks = order.items
    .map((item) => {
      const qty = Math.floor(Number(formData.get(`qty-${item.id}`) ?? 0));
      return { item, qty: Number.isFinite(qty) ? Math.min(Math.max(0, qty), item.returnable) : 0 };
    })
    .filter((pick) => pick.qty > 0);
  if (picks.length === 0) return { error: m.returnNoItems, values };
  if (!(RETURN_REASONS as readonly string[]).includes(rawReason)) return { error: m.returnReasonRequired, values };
  if (notes.length < RETURN_NOTES_MIN) return { error: m.returnNotesRequired, values };

  const reason = rawReason;
  const lines = await prisma.orderItem.findMany({
    where: { orderId: order.id, id: { in: picks.map((pick) => pick.item.id) } },
    select: { id: true, productId: true },
  });
  const productOf = new Map(lines.map((line) => [line.id, line.productId]));

  const created = await prisma.orderReturn.create({
    data: {
      orderId: order.id,
      reason,
      notes,
      source: "customer",
      refundAmount: picks.reduce((sum, pick) => sum + pick.item.price * pick.qty, 0),
      items: {
        create: picks.map((pick) => ({
          orderItemId: pick.item.id,
          productId: productOf.get(pick.item.id) ?? null,
          name: pick.item.name,
          price: pick.item.price,
          qty: pick.qty,
        })),
      },
    },
  });

  const itemList = picks.map((pick) => `${pick.item.name} ×${pick.qty}`).join(", ");
  await logActivity({
    actor: { name: customer.name, email: customer.email },
    action: "return.created",
    entityType: "order",
    entityId: order.id,
    orderId: order.id,
    summary: `Return requested by the customer from My account — ${itemList} (${reason})`,
    meta: { returnId: created.id, source: "customer" },
  }).catch(() => undefined);

  if (mailConfigured()) {
    after(async () => {
      await sendOrQueueMail({
        to: settings.email,
        subject: `Return request — ${order.reference}`,
        text: [
          `${customer.name} asked for a return from My account.`,
          "",
          `Order: ${order.reference}`,
          `Items: ${itemList}`,
          `Reason: ${reason}`,
          `Customer's note: ${notes}`,
          `Phone: ${customer.phone}`,
          "",
          "Review it in Admin → Orders → Returns awaiting inspection.",
        ].join("\n"),
      });
    });
  }

  refreshOrderPages(locale);
  return { success: m.returnRequested };
}

// ── Address book ───────────────────────────────────────────────────────────

const LABEL_MAX = 40;

function refreshAddresses(locale: AccountLocale) {
  revalidatePath(accountBase(locale), "layout");
  revalidatePath(locale === "ar" ? "/ar/checkout" : "/checkout");
}

/** Adds an address, or edits one when `id` is sent. */
export async function saveAddressAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const locale = localeOf(formData);
  const m = accountCopy(locale).msg;
  const customer = await signedInOrRedirect(locale);
  const id = str(formData, "id");
  const label = str(formData, "label").slice(0, LABEL_MAX);
  const address = str(formData, "address");
  const emirate = str(formData, "emirate");
  const makeDefault = formData.get("isDefault") === "on";
  const values = { label, address, emirate, isDefault: makeDefault ? "on" : "" };
  const fail = (error: string): AccountFormState => ({ error, values });

  if (address.length < 6) return fail(m.addressRequired);
  if (!emirate) return fail(m.emirateRequired);
  const tooLong = tooLongMessage(
    [
      [m.fields.address, address, FIELD_LIMITS.address],
      [m.fields.emirate, emirate, FIELD_LIMITS.emirate],
    ],
    m.tooLong,
  );
  if (tooLong) return fail(tooLong);

  if (id) {
    const updated = await prisma.customerAddress.updateMany({
      where: { id, customerId: customer.id },
      data: { label, address, emirate, ...(makeDefault ? { isDefault: true } : {}) },
    });
    if (updated.count === 0) return fail(m.addressNotFound);
    if (makeDefault) {
      await prisma.customerAddress.updateMany({
        where: { customerId: customer.id, id: { not: id } },
        data: { isDefault: false },
      });
    }
  } else {
    const count = await prisma.customerAddress.count({ where: { customerId: customer.id } });
    if (count >= ADDRESS_MAX) return fail(m.addressLimit(ADDRESS_MAX));
    const created = await prisma.customerAddress.create({
      data: { customerId: customer.id, label, address, emirate, isDefault: makeDefault || count === 0 },
    });
    if (created.isDefault) {
      await prisma.customerAddress.updateMany({
        where: { customerId: customer.id, id: { not: created.id } },
        data: { isDefault: false },
      });
    }
  }

  await syncDefaultAddress(customer.id);
  refreshAddresses(locale);
  return { success: m.addressSaved };
}

export async function deleteAddressAction(formData: FormData): Promise<void> {
  const locale = localeOf(formData);
  const customer = await signedInOrRedirect(locale);
  const id = str(formData, "id");
  if (!id) return;
  await prisma.customerAddress.deleteMany({ where: { id, customerId: customer.id } });
  await syncDefaultAddress(customer.id);
  refreshAddresses(locale);
}

export async function setDefaultAddressAction(formData: FormData): Promise<void> {
  const locale = localeOf(formData);
  const customer = await signedInOrRedirect(locale);
  const id = str(formData, "id");
  if (!id) return;
  const found = await prisma.customerAddress.updateMany({
    where: { id, customerId: customer.id },
    data: { isDefault: true },
  });
  if (found.count === 0) return;
  await prisma.customerAddress.updateMany({
    where: { customerId: customer.id, id: { not: id } },
    data: { isDefault: false },
  });
  await syncDefaultAddress(customer.id);
  refreshAddresses(locale);
}

// ── Signed-in devices ──────────────────────────────────────────────────────

/** Signs out one other browser (`intent=one` + `handle`) or every other browser (`intent=others`). */
export async function endSessionAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const locale = localeOf(formData);
  const m = accountCopy(locale).msg;
  const customer = await signedInOrRedirect(locale);

  if (formData.get("intent") === "others") {
    await endCustomerSessions(customer.id, { keepCurrent: true });
    revalidatePath(`${accountBase(locale)}/security`);
    return { success: m.othersEnded };
  }
  await endCustomerSessionByHandle(customer.id, str(formData, "handle"));
  revalidatePath(`${accountBase(locale)}/security`);
  return { success: m.sessionEnded };
}

// ── Close the account ──────────────────────────────────────────────────────

/**
 * Closes the online account: the sign-in, saved addresses, wishlist and
 * sessions are deleted. The staff-side customer profile and its orders stay
 * (warranty and tax records); the orders simply leave the account. Signing up
 * again later with the same mobile number works like a first sign-up.
 */
export async function closeAccountAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const locale = localeOf(formData);
  const m = accountCopy(locale).msg;
  const customer = await signedInOrRedirect(locale);
  const password = String(formData.get("password") ?? "");

  if (formData.get("confirm") !== "on") return { error: m.closeConfirmRequired };

  const ip = await requestIp();
  const limit = await rateLimit(`customer-close:${customer.id}:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) return { error: m.tooMany(minutesFromSeconds(limit.retryAfterSeconds)) };
  if (!(await passwordMatches(customer.id, password))) return { error: m.currentWrong };

  await prisma.$transaction([
    prisma.customerSession.deleteMany({ where: { customerId: customer.id } }),
    prisma.wishlistItem.deleteMany({ where: { customerId: customer.id } }),
    prisma.customerAddress.deleteMany({ where: { customerId: customer.id } }),
    prisma.customerPasswordReset.deleteMany({ where: { customerId: customer.id } }),
    prisma.order.updateMany({ where: { customerId: customer.id }, data: { inAccount: false } }),
    prisma.customer.update({
      where: { id: customer.id },
      data: {
        passwordHash: null,
        accountCreatedAt: null,
        lastLoginAt: null,
        marketingConsent: false,
        address: null,
        emirate: null,
      },
    }),
  ]);

  await logActivity({
    actor: { name: customer.name, email: customer.email },
    action: "customer.closed",
    entityType: "customer",
    entityId: customer.id,
    summary: `Online account closed by the customer — ${customer.name}. Orders stay on the customer profile.`,
  }).catch(() => undefined);

  await destroyCustomerSession();
  refreshStorefront();
  redirect(locale === "ar" ? "/ar" : "/");
}
