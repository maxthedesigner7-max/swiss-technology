import "server-only";

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { hashPassword, signingSecret, verifyPassword } from "@/lib/auth";
import { phoneKey } from "@/lib/customers";
import { prisma } from "@/lib/db";
import { PATH_HEADER } from "@/lib/locale-header";

/**
 * Shopper accounts: sign up with name, mobile number, email and a password;
 * sign in with the mobile number or the email.
 *
 * Works like the staff login (src/lib/auth.ts) but with its own cookie and
 * session table, so a shopper session can never open the back office:
 * a random session id lives in CustomerSession and reaches the browser
 * HMAC-signed, so signing out or changing the password ends it server-side.
 */

const COOKIE_NAME = "swt_account";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days, like most shops
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128; // scrypt work grows with length; cap it
const RESET_TTL_MS = 60 * 60 * 1000;
const SEEN_EVERY_MS = 60 * 60 * 1000; // refresh a session's "last active" at most hourly

export type AccountLocale = "en" | "ar";

export type CustomerAccount = {
  id: string;
  name: string;
  firstName: string;
  email: string;
  phone: string;
  emirate: string | null;
  address: string | null;
  marketingConsent: boolean;
  accountCreatedAt: Date | null;
};

const ACCOUNT_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  emirate: true,
  address: true,
  marketingConsent: true,
  accountCreatedAt: true,
  passwordHash: true,
} satisfies Prisma.CustomerSelect;

type AccountRow = Prisma.CustomerGetPayload<{ select: typeof ACCOUNT_SELECT }>;

function toAccount(row: AccountRow): CustomerAccount {
  return {
    id: row.id,
    name: row.name,
    firstName: row.name.trim().split(/\s+/)[0] ?? row.name,
    email: row.email,
    phone: row.phone,
    emirate: row.emirate,
    address: row.address,
    marketingConsent: row.marketingConsent,
    accountCreatedAt: row.accountCreatedAt,
  };
}

function sign(id: string): string {
  // Domain-separated from the staff cookie, so one can't stand in for the other.
  return createHmac("sha256", signingSecret()).update(`customer-session\n${id}`).digest("base64url");
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

// ── Sessions ────────────────────────────────────────────────────────────────

export async function createCustomerSession(customerId: string): Promise<void> {
  const id = randomBytes(24).toString("base64url");
  const userAgent = ((await headers()).get("user-agent") ?? "").slice(0, 300) || null;
  await prisma.customerSession.create({
    data: {
      id,
      customerId,
      userAgent,
      lastSeenAt: new Date(),
      expiresAt: new Date(Date.now() + MAX_AGE_SECONDS * 1000),
    },
  });
  await prisma.customerSession
    .deleteMany({ where: { customerId, expiresAt: { lt: new Date() } } })
    .catch(() => undefined);

  (await cookies()).set(COOKIE_NAME, `${id}.${sign(id)}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });
}

/** The signed-in browser's session id (from its signed cookie), or null. */
export async function sessionIdFromCookie(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const [id, signature] = token.split(".");
  if (!id || !signature) return null;
  const expected = Buffer.from(sign(id));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  return id;
}

export async function destroyCustomerSession(): Promise<void> {
  const id = await sessionIdFromCookie();
  if (id) await prisma.customerSession.deleteMany({ where: { id } });
  (await cookies()).delete(COOKIE_NAME);
}

/** Signs a customer out everywhere (password change/reset), optionally keeping this browser. */
export async function endCustomerSessions(customerId: string, options: { keepCurrent?: boolean } = {}) {
  const keep = options.keepCurrent ? await sessionIdFromCookie() : null;
  await prisma.customerSession.deleteMany({
    where: { customerId, ...(keep ? { id: { not: keep } } : {}) },
  });
}

/**
 * The signed-in shopper, or null. Cached per request so the layout, the page
 * and any action share one lookup. A profile whose password was removed by
 * staff no longer counts as signed in.
 */
export const getCustomer = cache(async (): Promise<CustomerAccount | null> => {
  const id = await sessionIdFromCookie();
  if (!id) return null;
  try {
    const session = await prisma.customerSession.findUnique({
      where: { id },
      select: { expiresAt: true, lastSeenAt: true, customer: { select: ACCOUNT_SELECT } },
    });
    if (!session || session.expiresAt.getTime() < Date.now()) return null;
    if (!session.customer.passwordHash) return null;
    // "Last active" for My account → Security; best effort, never blocks the page.
    if (!session.lastSeenAt || Date.now() - session.lastSeenAt.getTime() > SEEN_EVERY_MS) {
      prisma.customerSession
        .updateMany({ where: { id }, data: { lastSeenAt: new Date() } })
        .catch(() => undefined);
    }
    return toAccount(session.customer);
  } catch {
    // The storefront still renders if the database is briefly unavailable.
    return null;
  }
});

export type AccountSession = {
  /** Stands in for the session id on the page (the id itself is half of the cookie). */
  handle: string;
  userAgent: string | null;
  createdAt: Date;
  lastSeenAt: Date;
  current: boolean;
};

export function sessionHandle(id: string): string {
  return createHash("sha256").update(`customer-session-handle\n${id}`).digest("base64url").slice(0, 22);
}

/** Signs one of the account's other browsers out, by its handle. */
export async function endCustomerSessionByHandle(customerId: string, handle: string): Promise<boolean> {
  if (!handle || handle.length > 40) return false;
  const current = await sessionIdFromCookie();
  const rows = await prisma.customerSession.findMany({ where: { customerId }, select: { id: true } });
  const match = rows.find((row) => row.id !== current && sessionHandle(row.id) === handle);
  if (!match) return false;
  await prisma.customerSession.deleteMany({ where: { id: match.id, customerId } });
  return true;
}

/** The browsers signed in to an account, most recently active first. */
export async function customerSessions(customerId: string): Promise<AccountSession[]> {
  const [rows, currentId] = await Promise.all([
    prisma.customerSession.findMany({
      where: { customerId, expiresAt: { gt: new Date() } },
      select: { id: true, userAgent: true, createdAt: true, lastSeenAt: true },
    }),
    sessionIdFromCookie(),
  ]);
  return rows
    .map((row) => ({
      handle: sessionHandle(row.id),
      userAgent: row.userAgent,
      createdAt: row.createdAt,
      lastSeenAt: row.lastSeenAt ?? row.createdAt,
      current: row.id === currentId,
    }))
    .sort((a, b) => Number(b.current) - Number(a.current) || b.lastSeenAt.getTime() - a.lastSeenAt.getTime());
}

export function accountBase(locale: AccountLocale): string {
  return `${locale === "ar" ? "/ar" : ""}/account`;
}

/**
 * Where to go after signing in. Only same-site paths are accepted, so a
 * crafted ?next= can't bounce the shopper to another website.
 */
export function safeNext(next: unknown, locale: AccountLocale): string {
  const fallback = accountBase(locale);
  if (typeof next !== "string") return fallback;
  const path = next.trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\") || path.length > 300) return fallback;
  // Never send someone back to a sign-in screen.
  if (/^(\/ar)?\/account\/(login|register|forgot|reset)/.test(path)) return fallback;
  return path;
}

export function loginPath(locale: AccountLocale, next?: string): string {
  const base = `${accountBase(locale)}/login`;
  return next ? `${base}?next=${encodeURIComponent(next)}` : base;
}

/** For account pages: the shopper, or a redirect to sign in that comes back here. */
export async function requireCustomer(locale: AccountLocale, returnTo: string): Promise<CustomerAccount> {
  const customer = await getCustomer();
  if (!customer) redirect(loginPath(locale, returnTo));
  return customer;
}

/**
 * For the account layout: the shopper, or a redirect to sign in that comes
 * back to the page that was asked for. Checking in the layout (above the
 * loading screen) makes it a real redirect before anything streams.
 */
export async function requireCustomerInLayout(locale: AccountLocale): Promise<CustomerAccount> {
  const customer = await getCustomer();
  if (!customer) redirect(loginPath(locale, safeNext((await headers()).get(PATH_HEADER), locale)));
  return customer;
}

// ── Credentials ─────────────────────────────────────────────────────────────

const DUMMY_HASH = hashPassword(randomBytes(16).toString("hex"));

/** The account a sign-in name points at: an email, or anything else read as a mobile number. */
async function findAccount(identifier: string) {
  const value = identifier.trim();
  if (!value) return null;
  if (value.includes("@")) {
    return prisma.customer.findFirst({
      where: { email: normalizeEmail(value), passwordHash: { not: null } },
      select: ACCOUNT_SELECT,
    });
  }
  const key = phoneKey(value);
  if (key.length < 7) return null;
  return prisma.customer.findFirst({
    where: { phoneKey: key, passwordHash: { not: null } },
    select: ACCOUNT_SELECT,
  });
}

export async function authenticateCustomer(identifier: string, password: string): Promise<CustomerAccount | null> {
  const row = await findAccount(identifier);
  // Always pay for one hash, so timing doesn't reveal which accounts exist.
  const ok = verifyPassword(password.slice(0, PASSWORD_MAX), row?.passwordHash ?? DUMMY_HASH);
  if (!row || !row.passwordHash || !ok) return null;
  await prisma.customer.update({ where: { id: row.id }, data: { lastLoginAt: new Date() } }).catch(() => undefined);
  return toAccount(row);
}

export async function passwordMatches(customerId: string, password: string): Promise<boolean> {
  const row = await prisma.customer.findUnique({ where: { id: customerId }, select: { passwordHash: true } });
  return verifyPassword(password.slice(0, PASSWORD_MAX), row?.passwordHash ?? DUMMY_HASH) && Boolean(row?.passwordHash);
}

/**
 * Which of an email / mobile number already belongs to another account.
 * Guest profiles (no password) don't count — signing up claims them.
 */
export async function accountConflict(
  email: string,
  phone: string,
  excludeId?: string,
): Promise<"email" | "phone" | null> {
  const key = phoneKey(phone);
  const others = await prisma.customer.findMany({
    where: {
      passwordHash: { not: null },
      ...(excludeId ? { id: { not: excludeId } } : {}),
      OR: [...(email ? [{ email: normalizeEmail(email) }] : []), ...(key ? [{ phoneKey: key }] : [])],
    },
    select: { email: true, phoneKey: true },
  });
  if (key && others.some((other) => other.phoneKey === key)) return "phone";
  if (email && others.some((other) => other.email === normalizeEmail(email))) return "email";
  return null;
}

export { hashPassword };

// ── Password reset links ────────────────────────────────────────────────────

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** A one-time token for an emailed reset link (only its hash is stored). */
export async function createPasswordResetToken(customerId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  // One live link per customer: asking again replaces the previous one.
  await prisma.customerPasswordReset.deleteMany({ where: { customerId } });
  await prisma.customerPasswordReset.create({
    data: { tokenHash: hashToken(token), customerId, expiresAt: new Date(Date.now() + RESET_TTL_MS) },
  });
  return token;
}

/** The customer a reset token belongs to while it is unused and in date, else null. */
export async function customerForResetToken(token: string): Promise<string | null> {
  if (!token || token.length > 100) return null;
  const row = await prisma.customerPasswordReset.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.usedAt || row.expiresAt.getTime() < Date.now()) return null;
  return row.customerId;
}

export async function consumeResetToken(token: string): Promise<void> {
  await prisma.customerPasswordReset.updateMany({
    where: { tokenHash: hashToken(token), usedAt: null },
    data: { usedAt: new Date() },
  });
}

export async function findAccountByEmail(email: string) {
  return prisma.customer.findFirst({
    where: { email: normalizeEmail(email), passwordHash: { not: null } },
    select: { id: true, name: true, email: true },
  });
}
