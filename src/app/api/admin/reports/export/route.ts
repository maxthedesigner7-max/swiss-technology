import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth";
import {
  getReportSnapshot,
  resolveReportWindow,
  type ReportSnapshot,
} from "@/lib/reporting";
import {
  ORDER_REVENUE_STATUSES,
  fulfilmentStatusLabel,
  paymentLabel,
  paymentStatusLabel,
  returnStatusLabel,
} from "@/lib/site";

export const dynamic = "force-dynamic";

type Dataset = "sales" | "products" | "categories" | "customers" | "inventory" | "returns";
type CsvValue = string | number | null | undefined;

const DATASETS: Dataset[] = ["sales", "products", "categories", "customers", "inventory", "returns"];

function isDataset(value: string): value is Dataset {
  return DATASETS.includes(value as Dataset);
}

function csvCell(value: CsvValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";

  let text = String(value);
  // Prevent spreadsheet formula execution from customer-supplied text.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function toCsv(headers: string[], rows: CsvValue[][]): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

function isoDateTime(value: Date | null): string {
  return value ? value.toISOString() : "";
}

function isBooked(status: string): boolean {
  return (ORDER_REVENUE_STATUSES as readonly string[]).includes(status);
}

function buildTable(
  report: ReportSnapshot,
  dataset: Dataset,
): { headers: string[]; rows: CsvValue[][] } {
  if (dataset === "sales") {
    const productLookup = new Map(
      report.productRows
        .filter((row) => row.productId)
        .map((row) => [row.productId as string, row]),
    );
    const bookedOrders = report.orders.filter((order) => isBooked(order.status));

    return {
      headers: [
        "Order",
        "Order date",
        "Customer",
        "Email",
        "Phone",
        "Order status",
        "Payment method",
        "Payment status",
        "Fulfilment status",
        "Product",
        "Brand",
        "Category",
        "Qty",
        "Unit price (AED)",
        "Line revenue (AED)",
        "Unit cost (AED)",
        "Line cost (AED)",
        "Line profit (AED)",
        "Margin %",
        "Order total (AED)",
        "Delivery fee (AED)",
        "Order refunded (AED)",
      ],
      rows: bookedOrders.flatMap((order) =>
        order.items.map((item) => {
          const product = item.productId ? productLookup.get(item.productId) : undefined;
          const lineRevenue = item.price * item.qty;
          const lineCost = item.costPrice * item.qty;
          const lineProfit = lineRevenue - lineCost;
          return [
            order.reference,
            isoDateTime(order.createdAt),
            order.customer,
            order.email,
            order.phone,
            order.status,
            paymentLabel(order.paymentMethod),
            paymentStatusLabel(order.paymentStatus),
            fulfilmentStatusLabel(order.fulfilmentStatus),
            item.name,
            product?.brand ?? "",
            product?.categoryName ?? "",
            item.qty,
            item.price,
            lineRevenue,
            item.costPrice,
            lineCost,
            lineProfit,
            lineRevenue > 0 ? Math.round((lineProfit / lineRevenue) * 100) : 0,
            order.total,
            order.deliveryFee,
            order.refundedAmount,
          ];
        }),
      ),
    };
  }

  if (dataset === "products") {
    return {
      headers: [
        "Product ID",
        "Product",
        "Brand",
        "Category",
        "Units sold",
        "Orders",
        "Revenue (AED)",
        "Cost (AED)",
        "Gross profit (AED)",
        "Margin %",
        "Current stock",
        "Status",
        "Last sold",
      ],
      rows: report.productRows.map((row) => [
        row.productId ?? "",
        row.name,
        row.brand,
        row.categoryName,
        row.units,
        row.orders,
        row.revenue,
        row.cost,
        row.profit,
        row.marginPct,
        row.stock ?? "",
        row.status ?? "",
        isoDateTime(row.lastSold),
      ]),
    };
  }

  if (dataset === "categories") {
    return {
      headers: [
        "Category",
        "Units sold",
        "Orders",
        "Revenue (AED)",
        "Cost (AED)",
        "Gross profit (AED)",
        "Margin %",
        "Share of item revenue %",
      ],
      rows: report.categoryRows.map((row) => [
        row.label,
        row.units,
        row.orders,
        row.revenue,
        row.cost,
        row.profit,
        row.marginPct,
        row.sharePct,
      ]),
    };
  }

  if (dataset === "customers") {
    return {
      headers: [
        "Customer ID",
        "Customer",
        "Email",
        "Phone",
        "Orders",
        "Revenue (AED)",
        "Average order (AED)",
        "First order",
        "Last order",
      ],
      rows: report.customerRows.map((row) => [
        row.customerId ?? "",
        row.name,
        row.email,
        row.phone,
        row.orders,
        row.revenue,
        row.aov,
        isoDateTime(row.firstOrder),
        isoDateTime(row.lastOrder),
      ]),
    };
  }

  if (dataset === "inventory") {
    return {
      headers: [
        "Product ID",
        "Product",
        "Brand",
        "Category",
        "Status",
        "Stock",
        "Unit cost (AED)",
        "Capital (AED)",
        "Retail value (AED)",
        "Potential margin (AED)",
        "Stocked date",
        "Days on hand",
        "Age bucket",
        "Views",
      ],
      rows: report.inventory.rows.map((row) => [
        row.id,
        row.name,
        row.brand,
        row.categoryName,
        row.status,
        row.stock,
        row.costPrice,
        row.capital,
        row.retail,
        row.potential,
        isoDateTime(row.stockedAt),
        row.days,
        row.ageLabel,
        row.views,
      ]),
    };
  }

  return {
    headers: [
      "Return date",
      "Order",
      "Customer",
      "Status",
      "Reason",
      "Refund amount (AED)",
      "Items",
      "Units",
      "Restocked units",
      "Resolved date",
    ],
    rows: report.returnRows.map((row) => [
      isoDateTime(row.createdAt),
      row.order.reference,
      row.order.customer,
      returnStatusLabel(row.status),
      row.reason,
      row.refundAmount,
      row.items.map((item) => `${item.name} ×${item.qty}`).join("; "),
      row.items.reduce((sum, item) => sum + item.qty, 0),
      row.items.filter((item) => item.restocked).reduce((sum, item) => sum + item.qty, 0),
      isoDateTime(row.resolvedAt),
    ]),
  };
}

export async function GET(request: Request) {
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // Same rule as the Reports page, so a staff member granted Reports can export too.
  if (!session.permissions.includes("reports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const datasetParam = url.searchParams.get("dataset") ?? "sales";
  if (!isDataset(datasetParam)) {
    return NextResponse.json({ error: "Unknown report dataset" }, { status: 400 });
  }

  const window = resolveReportWindow(
    url.searchParams.get("range"),
    url.searchParams.get("from"),
    url.searchParams.get("to"),
  );
  const report = await getReportSnapshot(window);
  const { headers, rows } = buildTable(report, datasetParam);
  const csv = toCsv(headers, rows);

  const periodStamp =
    window.key === "all" ? "all-time" : `${window.fromInput}_${window.toInput}`;
  const filename = `swiss-technology-${datasetParam}-${periodStamp}.csv`;

  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
