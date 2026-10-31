"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_GATE_COOKIE } from "@/lib/admin-gate";
import { authenticate, createSession, destroySession } from "@/lib/auth";
import { clearRateLimit, minutesFromSeconds, rateLimit, requestIp } from "@/lib/rate-limit";

export type LoginState = { error: string; email: string } | null;

const ATTEMPT_LIMIT = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const IP_LIMIT = 30;
const IP_WINDOW_MS = 15 * 60 * 1000;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Enter your email and password.", email };

  const ip = await requestIp();
  const emailKey = `login:account:${email.toLowerCase()}:${ip}`;
  const ipKey = `login:ip:${ip}`;

  const attempt = await rateLimit(emailKey, ATTEMPT_LIMIT, ATTEMPT_WINDOW_MS);
  const flood = await rateLimit(ipKey, IP_LIMIT, IP_WINDOW_MS);

  if (!attempt.allowed || !flood.allowed) {
    const wait = minutesFromSeconds(Math.max(attempt.retryAfterSeconds, flood.retryAfterSeconds));
    return {
      error: `Too many sign-in attempts. Try again in ${wait} minute${wait === 1 ? "" : "s"}.`,
      email,
    };
  }

  const user = await authenticate(email, password);
  if (!user) return { error: "Those credentials don't match an admin account.", email };

  await clearRateLimit(emailKey);
  await createSession(user);
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  // Close the staff gate too: the admin is hidden again until the secret
  // entry address is used, so leave for the storefront rather than its 404.
  (await cookies()).delete(ADMIN_GATE_COOKIE);
  redirect("/");
}
