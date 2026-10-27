import { AdminShell } from "@/components/admin/admin-shell";
import type { AdminNotification } from "@/components/admin/admin-notifications";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireAdmin();

  const staleBefore = new Date();
  staleBefore.setDate(staleBefore.getDate() - 1);

  const tomorrow = new Date();
  tomorrow.setHours(0, 0, 0, 0);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [pending, unread, stale, returns, outOfStock, deliveriesDue] = await Promise.all([
    prisma.order.count({ where: { status: "pending" } }),
    prisma.message.count({ where: { read: false } }),
    prisma.order.count({ where: { status: "reserved", createdAt: { lt: staleBefore } } }),
    prisma.orderReturn.count({ where: { status: "requested" } }),
    prisma.product.count({ where: { status: "active", stock: 0 } }),
    prisma.purchaseOrder.count({
      where: {
        status: { in: ["ordered", "partially-received"] },
        expectedAt: { lt: tomorrow },
      },
    }),
  ]);

  const notifications: AdminNotification[] = [
    { count: pending, label: "New orders awaiting confirmation", href: "/admin/orders?status=pending" },
    { count: unread, label: "Unread messages", href: "/admin/messages" },
    { count: stale, label: "Reservations older than a day", href: "/admin/orders?status=reserved" },
    { count: returns, label: "Returns awaiting inspection", href: "/admin/orders?returns=requested" },
    { count: outOfStock, label: "Products out of stock", href: "/admin/products?status=active&stock=out" },
    { count: deliveriesDue, label: "Purchase orders due or overdue", href: "/admin/purchase-orders?due=1" },
  ].filter((item) => item.count > 0);

  return (
    <AdminShell user={user} notifications={notifications} badges={{ orders: pending, messages: unread }}>
      {children}
    </AdminShell>
  );
}
