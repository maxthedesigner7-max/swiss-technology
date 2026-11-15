import { NextResponse } from "next/server";
import { getCustomer, sessionHandle } from "@/lib/customer-auth";
import { prisma } from "@/lib/db";
import { minutesFromSeconds, rateLimit, requestIp } from "@/lib/rate-limit";
import { isPlaceholderSerial } from "@/lib/unit-meta";

export const dynamic = "force-dynamic";

/**
 * My account → Security → "Download my data": everything the online account
 * holds about the signed-in shopper, as a JSON file. Only orders in the
 * account are included (the same ones My account shows).
 */
export async function GET() {
  const customer = await getCustomer();
  if (!customer) {
    return NextResponse.json({ error: "Sign in to download your data." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const limit = await rateLimit(`account-export:${customer.id}:${await requestIp()}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many downloads. Try again in ${minutesFromSeconds(limit.retryAfterSeconds)} minutes.` },
      { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const [addresses, orders, wishlist, sessions] = await Promise.all([
    prisma.customerAddress.findMany({
      where: { customerId: customer.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      select: { label: true, address: true, emirate: true, isDefault: true, createdAt: true },
    }),
    prisma.order.findMany({
      where: { customerId: customer.id, inAccount: true },
      orderBy: { createdAt: "desc" },
      select: {
        reference: true,
        createdAt: true,
        status: true,
        fulfilmentStatus: true,
        fulfillment: true,
        paymentMethod: true,
        paymentStatus: true,
        customer: true,
        phone: true,
        email: true,
        address: true,
        emirate: true,
        notes: true,
        subtotal: true,
        deliveryFee: true,
        discountCode: true,
        discountAmount: true,
        total: true,
        refundedAmount: true,
        deliveredAt: true,
        items: {
          select: {
            name: true,
            qty: true,
            price: true,
            units: { where: { status: "sold" }, select: { serial: true } },
          },
        },
        returns: {
          orderBy: { createdAt: "asc" },
          select: {
            status: true,
            reason: true,
            notes: true,
            refundAmount: true,
            createdAt: true,
            items: { select: { name: true, qty: true } },
          },
        },
      },
    }),
    prisma.wishlistItem.findMany({
      where: { customerId: customer.id },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true, savedPrice: true, product: { select: { name: true, slug: true } } },
    }),
    prisma.customerSession.findMany({
      where: { customerId: customer.id, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      select: { id: true, userAgent: true, createdAt: true, lastSeenAt: true },
    }),
  ]);

  const data = {
    exportedAt: new Date().toISOString(),
    profile: {
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      marketingConsent: customer.marketingConsent,
      accountCreatedAt: customer.accountCreatedAt,
    },
    addresses,
    orders: orders.map(({ items, ...order }) => ({
      ...order,
      items: items.map(({ units, ...item }) => ({
        ...item,
        serials: units.map((unit) => unit.serial).filter((serial) => !isPlaceholderSerial(serial)),
      })),
    })),
    wishlist: wishlist.map((item) => ({
      name: item.product.name,
      slug: item.product.slug,
      savedPrice: item.savedPrice,
      savedAt: item.createdAt,
    })),
    // The session id is half of the sign-in cookie, so only a stand-in goes in the file.
    signedInBrowsers: sessions.map((session) => ({
      id: sessionHandle(session.id),
      browser: session.userAgent,
      signedInAt: session.createdAt,
      lastActiveAt: session.lastSeenAt ?? session.createdAt,
    })),
  };

  // The shop's date (UAE), not the server's: YYYY-MM-DD.
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(new Date());
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="swiss-technology-account-${day}.json"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
