import Link from "next/link";
import { StoreIcon, TruckIcon } from "@/components/icons";

const TABS = [
  { key: "purchase-orders", href: "/admin/purchase-orders", label: "Purchase orders", icon: TruckIcon },
  { key: "suppliers", href: "/admin/suppliers", label: "Suppliers", icon: StoreIcon },
] as const;

export function PurchasingTabs({ active }: { active: (typeof TABS)[number]["key"] }) {
  return (
    <nav className="inline-flex rounded-xl border border-line bg-white p-1">
      {TABS.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            active === tab.key ? "bg-brand/8 text-brand" : "text-muted hover:bg-surface hover:text-ink"
          }`}
        >
          <tab.icon className="h-4 w-4" />
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
