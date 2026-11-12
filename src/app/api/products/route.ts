import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { PUBLIC_PRODUCT_SELECT, toPricedProductViews } from "@/lib/queries";

/** Live price and stock for the cart, wishlist and checkout: public fields only. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slugs = (searchParams.get("slugs") ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter((slug) => slug && slug.length <= 200)
    .slice(0, 60);

  if (slugs.length === 0) return NextResponse.json({ products: [] });

  const products = await prisma.product.findMany({
    // Sold listings still come back so a saved or carted device shows as sold out;
    // drafts never do. Checkout itself only accepts active listings.
    where: { slug: { in: slugs }, status: { not: "draft" } },
    select: PUBLIC_PRODUCT_SELECT,
  });

  return NextResponse.json(
    { products: await toPricedProductViews(products) },
    { headers: { "cache-control": "private, no-store" } },
  );
}
