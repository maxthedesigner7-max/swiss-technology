import { getActiveSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseJsonArray } from "@/lib/format";

export const dynamic = "force-dynamic";

type CsvValue = string | number | boolean | null | undefined;

function csvCell(value: CsvValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function toCsv(headers: string[], rows: CsvValue[][]): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export async function GET() {
  const session = await getActiveSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.permissions.includes("products")) return Response.json({ error: "Forbidden" }, { status: 403 });

  const products = await prisma.product.findMany({ orderBy: [{ brand: "asc" }, { name: "asc" }] });
  const headers = [
    "slug",
    "name",
    "brand",
    "category",
    "condition",
    "price",
    "oldPrice",
    "costPrice",
    "stock",
    "storage",
    "color",
    "battery",
    "processor",
    "ram",
    "graphics",
    "screen",
    "description",
    "features",
    "images",
    "status",
    "featured",
  ];
  const rows = products.map((product) => [
    product.slug,
    product.name,
    product.brand,
    product.category,
    product.condition,
    product.price,
    product.oldPrice,
    product.costPrice,
    product.stock,
    product.storage,
    product.color,
    product.battery,
    product.processor,
    product.ram,
    product.graphics,
    product.screen,
    product.description,
    parseJsonArray(product.features).join("|"),
    parseJsonArray(product.images).join("|"),
    product.status,
    product.featured,
  ]);
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(`\uFEFF${toCsv(headers, rows)}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="swiss-technology-catalogue-${stamp}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
