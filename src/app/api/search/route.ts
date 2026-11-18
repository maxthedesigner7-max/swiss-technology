import { NextResponse } from "next/server";
import { getVisibleCategories } from "@/lib/categories";
import { categoryLabelIn } from "@/lib/category-list";
import { getAllActiveProducts } from "@/lib/queries";
import { CATEGORY_EXTRAS } from "@/lib/search-aliases";
import { matchesLabels, parseQuery } from "@/lib/search";
import { filterProducts, parseShopParams } from "@/lib/shop-filters";
import { toLite } from "@/lib/store-menu";

const MAX_PRODUCTS = 6;
const MAX_SUGGESTIONS = 5;

export type SearchSuggestion =
  | { kind: "category"; key: string; label: string; count: number }
  | { kind: "brand"; name: string; count: number };

/**
 * The header's search-as-you-type: matching categories and brands (shortcuts
 * into the shop's filters) plus the first few matching listings. Uses the
 * shop's own search, so the dropdown and the results page always agree.
 * Public listing fields only.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 80);
  const lang = searchParams.get("lang") === "ar" ? "ar" : "en";
  if (q.length < 2) return NextResponse.json({ q, suggestions: [], products: [], total: 0 });

  const [all, categories] = await Promise.all([getAllActiveProducts(), getVisibleCategories()]);
  const visible = new Set(categories.map((category) => category.key));
  const listed = all.filter((product) => visible.has(product.category));
  const matches = filterProducts(listed, parseShopParams({ q }), { categories });
  const query = parseQuery(q);

  const suggestions: SearchSuggestion[] = [];
  for (const category of categories) {
    const count = listed.filter((product) => product.category === category.key && product.stock > 0).length;
    if (count === 0) continue;
    if (matchesLabels(query, [category.name, category.nameAr, ...(CATEGORY_EXTRAS[category.key] ?? [])])) {
      suggestions.push({ kind: "category", key: category.key, label: categoryLabelIn(categories, category.key, lang), count });
    }
  }
  const brandCounts = new Map<string, number>();
  for (const product of listed) {
    if (product.stock > 0 && matchesLabels(query, [product.brand])) {
      brandCounts.set(product.brand, (brandCounts.get(product.brand) ?? 0) + 1);
    }
  }
  for (const [name, count] of [...brandCounts].sort((a, b) => b[1] - a[1])) {
    suggestions.push({ kind: "brand", name, count });
  }

  // In-stock listings first, each group best match first.
  const ranked = [...matches.filter((product) => product.stock > 0), ...matches.filter((product) => product.stock <= 0)];

  return NextResponse.json(
    {
      q,
      suggestions: suggestions.slice(0, MAX_SUGGESTIONS),
      products: ranked.slice(0, MAX_PRODUCTS).map(toLite),
      total: matches.length,
    },
    { headers: { "cache-control": "private, max-age=30" } },
  );
}
