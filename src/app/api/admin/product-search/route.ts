import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth";
import { containsText, prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  // Any signed-in staff member: used by both the order editor and purchasing.
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  const includeSold = new URL(request.url).searchParams.get("includeSold") === "1";
  if (query.length < 2) {
    return NextResponse.json({ products: [] });
  }

  const products = await prisma.product.findMany({
    where: {
      ...(includeSold ? { status: { in: ["active", "sold"] } } : { status: "active" }),
      OR: [{ name: containsText(query) }, { brand: containsText(query) }, { slug: containsText(query) }],
    },
    orderBy: { name: "asc" },
    take: 8,
    select: { id: true, name: true, brand: true, price: true, costPrice: true, stock: true, status: true },
  });

  return NextResponse.json({ products });
}
