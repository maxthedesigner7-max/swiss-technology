import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SuppliersLayout({ children }: { children: React.ReactNode }) {
  await requirePermission("purchasing");
  return children;
}
