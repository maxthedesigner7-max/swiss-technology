import type { Metadata } from "next";
import { ProductImportForm } from "@/components/admin/product-import-form";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Import catalogue — Admin" };

export default async function AdminProductImportPage() {
  await requireAdmin();

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-bold tracking-tight text-ink">Import catalogue</h1>
          <p className="mt-1 text-sm text-muted">
            Preview a CSV before creating or updating products. The template matches the export format exactly.
          </p>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <ProductImportForm />
      </div>
    </>
  );
}
