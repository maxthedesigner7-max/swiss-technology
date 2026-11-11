import Link from "next/link";
import { ProductForm } from "@/components/admin/product-form";
import { requirePermission } from "@/lib/auth";
import { getCategories } from "@/lib/categories";

export default async function NewProductPage() {
  await requirePermission("products");
  const categories = await getCategories();
  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <Link href="/admin/products" className="text-xs font-medium text-muted transition hover:text-brand">
            ← Products
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Add product</h1>
          <p className="mt-1 text-sm text-muted">List a new certified device in the catalogue.</p>
        </div>
      </div>
      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <ProductForm categories={categories} />
      </div>
    </>
  );
}
