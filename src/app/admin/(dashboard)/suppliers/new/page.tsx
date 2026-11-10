import type { Metadata } from "next";
import Link from "next/link";
import { SupplierForm } from "@/components/admin/supplier-form";
import { requirePermission } from "@/lib/auth";

export const metadata: Metadata = { title: "New supplier — Admin" };

export default async function NewSupplierPage() {
  await requirePermission("purchasing");
  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <Link href="/admin/suppliers" className="text-xs font-medium text-muted transition hover:text-brand">
            ← All suppliers
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">New supplier</h1>
          <p className="mt-1 text-sm text-muted">
            Keep contact details, payment terms and notes in one place before raising a purchase order.
          </p>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <SupplierForm cancelHref="/admin/suppliers" />
      </div>
    </>
  );
}
