import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth";
import { containsText, prisma } from "@/lib/db";
import { formatAED, parseJsonArray } from "@/lib/format";

export const dynamic = "force-dynamic";

export type SearchResult = {
  type: "order" | "product" | "customer";
  href: string;
  title: string;
  subtitle: string;
  image?: string;
  status?: string;
};

/**
 * Search behind the admin's Ctrl+K palette: orders, products and customers,
 * each only for staff whose permissions cover that module.
 */
export async function GET(request: Request) {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (q.length < 2) return NextResponse.json({ results: [] });

  const can = (module: "orders" | "products" | "customers") => session.permissions.includes(module);

  const [orders, products, customers] = await Promise.all([
    can("orders")
      ? prisma.order.findMany({
          where: {
            OR: [
              { reference: containsText(q) },
              { customer: containsText(q) },
              { email: containsText(q) },
              { phone: containsText(q) },
            ],
          },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: { id: true, reference: true, customer: true, total: true, status: true },
        })
      : [],
    can("products")
      ? prisma.product.findMany({
          where: { OR: [{ name: containsText(q) }, { brand: containsText(q) }, { slug: containsText(q) }] },
          orderBy: { updatedAt: "desc" },
          take: 5,
          select: { id: true, name: true, brand: true, price: true, stock: true, images: true, status: true },
        })
      : [],
    can("customers")
      ? prisma.customer.findMany({
          where: { OR: [{ name: containsText(q) }, { email: containsText(q) }, { phone: containsText(q) }] },
          orderBy: { updatedAt: "desc" },
          take: 5,
          select: { id: true, name: true, email: true, phone: true },
        })
      : [],
  ]);

  const results: SearchResult[] = [
    ...orders.map((order) => ({
      type: "order" as const,
      href: `/admin/orders/${order.id}`,
      title: `${order.reference} · ${order.customer}`,
      subtitle: formatAED(order.total),
      status: order.status,
    })),
    ...products.map((product) => ({
      type: "product" as const,
      href: `/admin/products/${product.id}`,
      title: product.name,
      subtitle: `${product.brand} · ${formatAED(product.price)} · ${product.stock} in stock`,
      image: parseJsonArray(product.images)[0],
      status: product.status,
    })),
    ...customers.map((customer) => ({
      type: "customer" as const,
      href: `/admin/customers/${customer.id}`,
      title: customer.name,
      subtitle: [customer.phone, customer.email].filter(Boolean).join(" · "),
    })),
  ];

  return NextResponse.json({ results });
}
