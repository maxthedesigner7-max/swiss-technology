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

const SAMPLE = [
  "dell-latitude-5420-i7-16gb-example",
  "Dell Latitude 5420 i7 16GB 512GB",
  "Dell",
  "laptops",
  "Excellent",
  "2199",
  "2499",
  "1700",
  "1",
  "512GB",
  "Black",
  "88%",
  "Intel Core i7-1185G7",
  "16GB DDR4",
  "Intel Iris Xe",
  "14\" Full HD",
  "Certified pre-owned business laptop, inspected and graded.",
  "Battery health 88%|Up to 6-month warranty|Charger included",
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
