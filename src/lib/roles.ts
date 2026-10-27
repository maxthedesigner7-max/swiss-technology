export type AdminRole = "owner" | "manager" | "staff";

export const ADMIN_ROLES: AdminRole[] = ["owner", "manager", "staff"];

export const ROLE_LABELS: Record<AdminRole, string> = {
  owner: "Owner",
  manager: "Manager",
  staff: "Staff",
};

export function isAdminRole(value: string): value is AdminRole {
  return value === "owner" || value === "manager" || value === "staff";
}

export function asAdminRole(value: unknown): AdminRole {
  return value === "owner" || value === "manager" || value === "staff" ? value : "staff";
}

/* ---------------------------------------------------------------- *
 * Modules and permissions
 * ---------------------------------------------------------------- */

export const ADMIN_MODULES = [
  { key: "dashboard", label: "Dashboard" },
  { key: "products", label: "Products" },
  { key: "inventory", label: "Inventory" },
  { key: "serials", label: "Device serials" },
  { key: "orders", label: "Orders" },
  { key: "customers", label: "Customers" },
  { key: "messages", label: "Messages" },
  { key: "reports", label: "Reports" },
  { key: "purchasing", label: "Purchasing" },
  { key: "discounts", label: "Discounts" },
  { key: "activity", label: "Activity log" },
  { key: "settings", label: "Store settings" },
  { key: "staff", label: "Staff accounts" },
] as const;

export type AdminModule = (typeof ADMIN_MODULES)[number]["key"];

/** Modules only the owner may hold — they are never granted to anyone else. */
export const OWNER_ONLY_MODULES: AdminModule[] = ["settings", "staff"];

/** What each role can reach by default. */
export const ROLE_MODULES: Record<AdminRole, AdminModule[]> = {
  owner: ADMIN_MODULES.map((module) => module.key),
  manager: [
    "dashboard",
    "products",
    "inventory",
    "serials",
    "orders",
    "customers",
    "messages",
    "reports",
    "purchasing",
    "discounts",
    "activity",
  ],
  staff: ["dashboard", "products", "inventory", "serials", "orders", "customers", "messages"],
};

/**
 * The effective permission list for a user: their role defaults plus any
 * extra modules granted to them by the owner. Owner-only modules are never
 * grantable.
 */
export function permissionsFor(role: AdminRole, grants: string[] | null | undefined): AdminModule[] {
  const base = new Set<AdminModule>(ROLE_MODULES[role] ?? ROLE_MODULES.staff);
  for (const grant of grants ?? []) {
    if (!isAdminModule(grant)) continue;
    if (OWNER_ONLY_MODULES.includes(grant)) continue;
    base.add(grant);
  }
  return Array.from(base);
}

export function isAdminModule(value: string): value is AdminModule {
  return ADMIN_MODULES.some((module) => module.key === value);
}

/** Modules an owner may hand out (everything except the owner-only ones). */
export function grantableModules(): AdminModule[] {
  return ADMIN_MODULES.map((module) => module.key).filter(
    (key) => !OWNER_ONLY_MODULES.includes(key as AdminModule),
  );
}

export function parseGrants(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
}
