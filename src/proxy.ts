import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_GATE_COOKIE, ADMIN_HIDDEN_HEADER } from "@/lib/admin-gate";
import { LOCALE_HEADER, PATH_HEADER } from "@/lib/locale-header";

/**
 * Hides the back office from everyone but staff, in front of the app's own
 * login (the only login). Enabled when ADMIN_ENTRY_PATH is set (production);
 * off otherwise.
 *
 * - /admin and /api/admin answer with the shop's ordinary 404 unless the
 *   browser holds the gate cookie, so the admin doesn't appear to exist.
 * - The secret entry address (ADMIN_ENTRY_PATH) sets the cookie and forwards
 *   to /admin, where staff sign in as usual. The cookie lasts until the
 *   browser closes or staff sign out, then the secret address is needed again.
 *
 * Staff accounts, sessions and per-action permission checks are unchanged.
 */

function gateConfig() {
  const entry = process.env.ADMIN_ENTRY_PATH?.trim().replace(/\/+$/, "");
  if (!entry) return null;
  return { entry: entry.startsWith("/") ? entry : `/${entry}` };
}

function sameBytes(a: Buffer, b: Buffer) {
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Cookie value tied to the entry address: changing it signs everyone out of the gate. */
function gateToken(gate: { entry: string }) {
  return createHmac("sha256", process.env.SESSION_SECRET ?? "")
    .update(`admin-gate\n${gate.entry}`)
    .digest("base64url");
}

function hasGateCookie(request: NextRequest, token: string) {
  const value = request.cookies.get(ADMIN_GATE_COOKIE)?.value ?? "";
  return sameBytes(Buffer.from(value), Buffer.from(token));
}

const noStore = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };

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

/**
 * Tells the root layout which language the page is in, so <html lang> is
 * right for the Arabic storefront. Always overwritten, never taken from the
 * client.
 */
function withLocale(request: NextRequest, headers = new Headers(request.headers)) {
  const { pathname } = request.nextUrl;
  const arabic = pathname === "/ar" || pathname.startsWith("/ar/");
  headers.set(LOCALE_HEADER, arabic ? "ar" : "en");
  const search = new URLSearchParams(request.nextUrl.search);
  search.delete("_rsc");
  const query = search.toString();
  headers.set(PATH_HEADER, query ? `${pathname}?${query}` : pathname);
  return NextResponse.next({ request: { headers } });
}

export function proxy(request: NextRequest) {
  const gate = gateConfig();
  if (!gate) return withLocale(request);

  const { pathname } = request.nextUrl;
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/");

  if (pathname === gate.entry) {
    // From the origin only: behind the host's proxy request.url can differ
    // from the public address.
    const response = NextResponse.redirect(new URL("/admin", request.nextUrl.origin), { status: 303, headers: noStore });
    // No maxAge: a browser-session cookie, gone when the browser closes.
    response.cookies.set(ADMIN_GATE_COOKIE, gateToken(gate), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
    return response;
  }

  if (!isAdmin) return withLocale(request);
  if (!hasGateCookie(request, gateToken(gate))) return hideAdmin(request);
  const headers = new Headers(request.headers);
  headers.delete(ADMIN_HIDDEN_HEADER);
  return withLocale(request, headers);
}

export const config = {
  // Everything except build assets, uploaded photos and the health check: the
  // entry address is a runtime setting, so it can't be listed here.
  matcher: ["/((?!_next/static|_next/image|media/|api/health|favicon\\.ico).*)"],
};
