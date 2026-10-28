import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_HIDDEN_HEADER } from "@/lib/admin-gate";

/**
 * Hides the back office from everyone but staff, in front of the app's own
 * login. Enabled when ADMIN_ENTRY_PATH, ADMIN_GATE_USER and
 * ADMIN_GATE_PASSWORD_SHA256 are all set (production); off otherwise.
 *
 * - /admin and /api/admin answer with the shop's ordinary 404 unless the
 *   browser holds the gate cookie, so the admin doesn't appear to exist.
 * - The secret entry address (ADMIN_ENTRY_PATH) asks for the gate username and
 *   password (HTTP Basic), sets the cookie and forwards to /admin.
 * - Every admin request also needs those Basic credentials, which the browser
 *   resends by itself once entered.
 *
 * Staff accounts, sessions and per-action permission checks are unchanged.
 */

const GATE_COOKIE = "swt_gate";
const GATE_MAX_AGE = 60 * 60 * 24 * 90;
const REALM = "Swiss Technology staff";

function gateConfig() {
  const entry = process.env.ADMIN_ENTRY_PATH?.trim().replace(/\/+$/, "");
  const user = process.env.ADMIN_GATE_USER?.trim();
  const hash = process.env.ADMIN_GATE_PASSWORD_SHA256?.trim().toLowerCase();
  if (!entry || !user || !hash || !/^[0-9a-f]{64}$/.test(hash)) return null;
  return { entry: entry.startsWith("/") ? entry : `/${entry}`, user, hash };
}

const sha256 = (value: string) => createHash("sha256").update(value).digest();

function sameBytes(a: Buffer, b: Buffer) {
  return a.length === b.length && timingSafeEqual(a, b);
}

/** True when the request carries the gate's Basic credentials. */
function hasGateCredentials(request: NextRequest, gate: { user: string; hash: string }) {
  const header = request.headers.get("authorization") ?? "";
  if (!header.startsWith("Basic ")) return false;
  const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
  const split = decoded.indexOf(":");
  if (split < 0) return false;
  const userOk = sameBytes(sha256(decoded.slice(0, split)), sha256(gate.user));
  const passwordOk = sameBytes(sha256(decoded.slice(split + 1)), Buffer.from(gate.hash, "hex"));
  return userOk && passwordOk;
}

/** Cookie value tied to the current gate settings: changing any of them signs everyone out of the gate. */
function gateToken(gate: { entry: string; user: string; hash: string }) {
  return createHmac("sha256", process.env.SESSION_SECRET ?? "")
    .update(`admin-gate\n${gate.entry}\n${gate.user}\n${gate.hash}`)
    .digest("base64url");
}

function hasGateCookie(request: NextRequest, token: string) {
  const value = request.cookies.get(GATE_COOKIE)?.value ?? "";
  return sameBytes(Buffer.from(value), Buffer.from(token));
}

const noStore = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };

function challenge() {
  return new NextResponse("Authentication required.", {
    status: 401,
    headers: { ...noStore, "WWW-Authenticate": `Basic realm="${REALM}", charset="UTF-8"` },
  });
}

/**
 * Makes /admin look like any missing page. Page requests are marked with a
 * header that next.config.ts rewrites to the storefront's 404 (the admin
 * layout also checks it). Server actions and API calls get a bare 404 here
 * and never reach the app.
 */
function hideAdmin(request: NextRequest) {
  const isPageView =
    (request.method === "GET" || request.method === "HEAD") &&
    !request.headers.has("next-action") &&
    !request.nextUrl.pathname.startsWith("/api/");
  if (!isPageView) return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "private, no-store" } });
  const headers = new Headers(request.headers);
  headers.set(ADMIN_HIDDEN_HEADER, "1");
  return NextResponse.next({ request: { headers } });
}

export function proxy(request: NextRequest) {
  const gate = gateConfig();
  if (!gate) return NextResponse.next();

  const { pathname } = request.nextUrl;
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/");

  if (pathname === gate.entry) {
    if (!hasGateCredentials(request, gate)) return challenge();
    // From the origin only: behind the host's proxy request.url carries the
    // Basic credentials as user:password@, which must not reach Location.
    const response = NextResponse.redirect(new URL("/admin", request.nextUrl.origin), { status: 303, headers: noStore });
    response.cookies.set(GATE_COOKIE, gateToken(gate), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: GATE_MAX_AGE,
    });
    return response;
  }

  if (!isAdmin) return NextResponse.next();
  if (!hasGateCookie(request, gateToken(gate))) return hideAdmin(request);
  if (!hasGateCredentials(request, gate)) return challenge();
  const headers = new Headers(request.headers);
  headers.delete(ADMIN_HIDDEN_HEADER);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Everything except build assets, uploaded photos and the health check: the
  // entry address is a runtime setting, so it can't be listed here.
  matcher: ["/((?!_next/static|_next/image|media/|api/health|favicon\\.ico).*)"],
};
