import { getActiveSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const HEADERS = [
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
  "description",
  "features",
  "images",
  "status",
  "featured",
];

const SAMPLE = [
  "iphone-15-pro-256gb-example",
  "iPhone 15 Pro 256GB",
  "Apple",
  "iphone",
  "Excellent",
  "3499",
  "3899",
  "2900",
  "1",
  "256GB",
  "Natural Titanium",
  "96%",
  "Certified pre-owned iPhone with a 12-month store warranty.",
  "Battery health 96%|12-month warranty|Original box",
  "/uploads/example-1.jpg|/uploads/example-2.jpg",
  "active",
  "false",
];

function cell(value: string): string {
  let text = value;
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export async function GET() {
  const session = await getActiveSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.permissions.includes("products")) return Response.json({ error: "Forbidden" }, { status: 403 });

  const csv = [HEADERS, SAMPLE].map((row) => row.map(cell).join(",")).join("\r\n");

  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="swiss-technology-catalogue-template.csv"',
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
