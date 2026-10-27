import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { DiscountForm } from "@/components/admin/discount-form";
import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "New discount — Admin" };

export default async function AdminNewDiscountPage() {
  await requirePermission("discounts");

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <Link
            href="/admin/discounts"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition hover:text-brand"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            All discounts
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">New discount</h1>
          <p className="mt-1 text-sm text-muted">Create a code customers can enter at checkout.</p>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <DiscountForm />
      </div>
    </>
  );
}
