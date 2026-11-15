import { prisma } from "@/lib/db";

type Actor = { name: string; email: string };

export async function logActivity({
  actor,
  action,
  entityType,
  entityId,
  summary,
  orderId,
  meta,
}: {
  actor: Actor;
  action: string;
  entityType:
    | "order"
    | "product"
    | "message"
    | "customer"
    | "purchase_order"
    | "supplier"
    | "settings"
    | "admin_user"
    | "discount";
  entityId: string;
  summary: string;
  orderId?: string | null;
  meta?: Record<string, unknown>;
}) {
  await prisma.activityEvent.create({
    data: {
      actorName: actor.name,
      actorEmail: actor.email,
      action,
      entityType,
      entityId,
      summary,
      orderId: orderId ?? null,
      meta: JSON.stringify(meta ?? {}),
    },
  });
}

/* ---------------------------------------------------------------- *
 * Audit trail presentation (shared by the activity page and cards)
 * ---------------------------------------------------------------- */

export const ACTIVITY_GROUPS = [
  { key: "order", label: "Orders" },
  { key: "product", label: "Products" },
  { key: "stock", label: "Stock" },
  { key: "customer", label: "Customers" },
  { key: "supplier", label: "Suppliers" },
  { key: "purchase_order", label: "Purchase orders" },
  { key: "discount", label: "Discounts" },
  { key: "admin_user", label: "Staff" },
  { key: "settings", label: "Settings" },
] as const;

export type ActivityGroup = (typeof ACTIVITY_GROUPS)[number]["key"];

/** Maps an event to the group it belongs to for filtering. */
export function activityGroup(action: string, entityType: string): ActivityGroup {
  if (action.startsWith("stock.")) return "stock";
  if (entityType === "product" && action.startsWith("product.")) return "product";
  if (
    entityType === "order" &&
    (action.startsWith("return.") || action.startsWith("order."))
  ) {
    return action.startsWith("return.") ? "order" : "order";
  }
  if (entityType === "purchase_order") return "purchase_order";
  if (
    entityType === "order" ||
    entityType === "customer" ||
    entityType === "product" ||
    entityType === "supplier" ||
    entityType === "discount" ||
    entityType === "admin_user" ||
    entityType === "settings"
  ) {
    return entityType as ActivityGroup;
  }
  return "order";
}

export const ACTIVITY_LABELS: Record<string, string> = {
  "order.created": "Order placed",
  "order.status": "Order status",
  "order.payment": "Payment",
  "order.fulfilment": "Fulfilment",
  "order.note": "Note added",
  "order.edited": "Order edited",
  "return.created": "Return requested",
  "return.received": "Return received",
  "return.refunded": "Refund issued",
  "return.rejected": "Return rejected",
  "product.created": "Product created",
  "product.updated": "Product updated",
  "product.status": "Product status",
  "product.deleted": "Product deleted",
  "product.bulk": "Bulk action",
  "product.imported": "Catalogue import",
  "product.unit.created": "Device added",
  "product.unit.updated": "Device updated",
  "product.unit.deleted": "Device removed",
  "stock.intake": "Stock received",
  "stock.adjustment": "Stock adjusted",
  "customer.created": "Customer created",
  "customer.updated": "Customer updated",
  "customer.deleted": "Customer deleted",
  "customer.registered": "Online account created",
  "customer.closed": "Online account closed",
  "order.claimed": "Order added to account",
  "supplier.created": "Supplier created",
  "supplier.updated": "Supplier updated",
  "supplier.deleted": "Supplier deleted",
  "purchase_order.created": "Purchase order created",
  "purchase_order.updated": "Purchase order updated",
  "purchase_order.ordered": "Purchase order ordered",
  "purchase_order.cancelled": "Purchase order cancelled",
  "purchase_order.deleted": "Purchase order deleted",
  "purchase_order.received": "Purchase order received",
  "discount.created": "Discount created",
  "discount.updated": "Discount updated",
  "discount.toggled": "Discount toggled",
  "discount.deleted": "Discount deleted",
  "staff.created": "Staff account created",
  "staff.updated": "Staff account updated",
  "settings.updated": "Store settings updated",
  "banner.created": "Home banner added",
  "banner.updated": "Home banner updated",
  "banner.deleted": "Home banner deleted",
};

export const ACTIVITY_STYLES: Record<string, string> = {
  "order.created": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  "order.status": "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  "order.payment": "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  "order.fulfilment": "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200",
  "order.note": "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200",
  "order.edited": "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  "return.created": "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  "return.received": "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  "return.refunded": "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  "return.rejected": "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200",
  "product.created": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  "product.updated": "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  "product.status": "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  "product.deleted": "bg-red-50 text-red-700 ring-1 ring-red-200",
  "product.bulk": "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  "product.imported": "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  "stock.intake": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  "stock.adjustment": "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  "customer.created": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  "customer.updated": "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  "customer.deleted": "bg-red-50 text-red-700 ring-1 ring-red-200",
  "customer.registered": "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  "customer.closed": "bg-zinc-100 text-zinc-700 ring-1 ring-zinc-200",
  "order.claimed": "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  "supplier.created": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  "supplier.updated": "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  "supplier.deleted": "bg-red-50 text-red-700 ring-1 ring-red-200",
  "purchase_order.created": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  "purchase_order.updated": "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  "purchase_order.ordered": "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  "purchase_order.cancelled": "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200",
  "purchase_order.deleted": "bg-red-50 text-red-700 ring-1 ring-red-200",
  "purchase_order.received": "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  "discount.created": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  "discount.updated": "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  "discount.toggled": "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  "discount.deleted": "bg-red-50 text-red-700 ring-1 ring-red-200",
  "staff.created": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  "staff.updated": "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  "settings.updated": "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200",
  "banner.created": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  "banner.updated": "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  "banner.deleted": "bg-red-50 text-red-700 ring-1 ring-red-200",
};

export function activityLabel(action: string): string {
  return ACTIVITY_LABELS[action] ?? action;
}

export function activityStyle(action: string): string {
  return ACTIVITY_STYLES[action] ?? "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200";
}

/** Where an event points to, when its record still exists. */
export function activityHref(entityType: string, entityId: string, orderId: string | null): string | null {
  switch (entityType) {
    case "order":
      return `/admin/orders/${entityId}`;
    case "product":
      return `/admin/products/${entityId}`;
    case "customer":
      return `/admin/customers/${entityId}`;
    case "supplier":
      return `/admin/suppliers/${entityId}`;
    case "purchase_order":
      return `/admin/purchase-orders/${entityId}`;
    case "admin_user":
      return `/admin/staff/${entityId}`;
    case "discount":
      return `/admin/discounts/${entityId}`;
    case "settings":
      return "/admin/settings";
    default:
      return orderId ? `/admin/orders/${orderId}` : null;
  }
}
