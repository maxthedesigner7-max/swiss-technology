import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { PrintButton } from "@/components/admin/print-button";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminDocumentsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireAdmin();

  return (
    <div className="min-h-screen bg-surface py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] items-center justify-between px-4 print:hidden">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-brand"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          Back to admin
        </Link>
        <PrintButton />
      </div>
      {children}
    </div>
  );
}
