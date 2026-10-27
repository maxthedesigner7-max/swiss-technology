import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { parseJsonArray } from "@/lib/format";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slugs = (searchParams.get("slugs") ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter(Boolean)
    .slice(0, 60);

  if (slugs.length === 0) return NextResponse.json({ products: [] });

  const products = await prisma.product.findMany({ where: { slug: { in: slugs } } });

  return NextResponse.json({
    products: products.map((product) => ({
      ...product,
      features: parseJsonArray(product.features),
      images: parseJsonArray(product.images),
    })),
  });
}
