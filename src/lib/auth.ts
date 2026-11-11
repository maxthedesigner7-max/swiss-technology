import "server-only";

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "@/lib/db";

const COOKIE_NAME = "swt_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function signingSecret(): string {
  const value = process.env.SESSION_SECRET?.trim();

  if (!value) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "SESSION_SECRET is required in production. Generate one with: node -e \"console.log(require('crypto').randomBytes(48).toString('base64url'))\"",
      );
    }
    return "dev-only-insecure-secret";
  }

  if (process.env.NODE_ENV === "production" && value.length < 32) {
    throw new Error("SESSION_SECRET must be at least 32 characters in production.");
  }

  if (process.env.NODE_ENV === "production" && value.startsWith("dev-only-")) {
    throw new Error("SESSION_SECRET still uses the development placeholder. Set a real random secret.");
  }

  return value;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hash] = parts;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (expected.length !== derived.length) return false;
  return timingSafeEqual(derived, expected);
}

// A hash of a random throwaway password, checked when the email is unknown.
const DUMMY_HASH = hashPassword(randomBytes(16).toString("hex"));

function sign(payload: string): string {
  return createHmac("sha256", signingSecret()).update(payload).digest("base64url");
}

import { asAdminRole, parseGrants, permissionsFor, type AdminModule, type AdminRole } from "@/lib/roles";

export type { AdminRole } from "@/lib/roles";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  permissions: AdminModule[];
};

/**
 * Starts a server-side session: a random id stored in AdminSession and handed
 * to the browser signed, so a cookie can't be forged and stops working as soon
 * as its row is deleted (sign-out, password reset).
 */
export async function createSession(user: SessionUser): Promise<void> {
  const id = randomBytes(24).toString("base64url");
  await prisma.adminSession.create({
    data: { id, userId: user.id, expiresAt: new Date(Date.now() + MAX_AGE_SECONDS * 1000) },
  });
  // Housekeeping: this user's long-expired sessions are no longer needed.
  await prisma.adminSession
    .deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } })
    .catch(() => undefined);

  const store = await cookies();
  store.set(COOKIE_NAME, `${id}.${sign(id)}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });
}

/** The session id from a correctly signed cookie, or null. */
async function sessionIdFromCookie(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const [id, signature] = token.split(".");
  if (!id || !signature) return null;

  const expected = Buffer.from(sign(id));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  return id;
}

/** Ends this browser's session on the server as well as clearing the cookie. */
export async function destroySession(): Promise<void> {
  const id = await sessionIdFromCookie();
  if (id) await prisma.adminSession.deleteMany({ where: { id } });
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

/**
 * Ends a staff member's open sessions (password reset, deactivation).
 * `keepCurrent` spares the browser making the request, for someone changing
 * their own password.
 */
export async function endSessionsFor(userId: string, options: { keepCurrent?: boolean } = {}): Promise<void> {
  const keep = options.keepCurrent ? await sessionIdFromCookie() : null;
  await prisma.adminSession.deleteMany({ where: { userId, ...(keep ? { id: { not: keep } } : {}) } });
}

/**
 * Resolves the session cookie to an active staff record. Returns null for a
 * missing, signed-out, expired, deactivated or deleted account. Cached per
 * request, so the admin layout and the page share one lookup.
 */
export const getActiveSession = cache(async (): Promise<SessionUser | null> => {
  const id = await sessionIdFromCookie();
  if (!id) return null;

  const session = await prisma.adminSession.findUnique({
    where: { id },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          active: true,
          grants: true,
        },
      },
    },
  });

  if (!session || session.expiresAt.getTime() < Date.now()) return null;
  const { user } = session;
  if (!user.active) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: asAdminRole(user.role),
    permissions: permissionsFor(asAdminRole(user.role), parseGrants(user.grants)),
  };
});

/**
 * Re-reads the staff record on every protected request so a deactivated or
 * demoted account takes effect immediately instead of waiting for its cookie.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getActiveSession();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requireRole(...roles: AdminRole[]): Promise<SessionUser> {
  const user = await requireAdmin();
  if (!roles.includes(user.role)) redirect("/admin?denied=1");
  return user;
}

/**
 * Requires a module. The user's role provides the defaults and the owner can
 * grant extra modules per staff account.
 */
export async function requirePermission(module: AdminModule): Promise<SessionUser> {
  const user = await requireAdmin();
  if (!user.permissions.includes(module)) redirect("/admin?denied=1");
  return user;
}

export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  const user = await prisma.adminUser.findUnique({ where: { email: email.trim().toLowerCase() } });
  // Always pay for one password hash, so the response time doesn't reveal
  // whether the email belongs to a staff account.
  const passwordOk = verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !user.active || !passwordOk) return null;

  await prisma.adminUser.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  }).catch(() => undefined);

  const role = asAdminRole(user.role);
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role,
    permissions: permissionsFor(role, parseGrants(user.grants)),
  };
}
