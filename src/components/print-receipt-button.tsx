"use client";

import { PrinterIcon } from "@/components/icons";

/** Opens the browser's print dialog, where "Save as PDF" downloads the receipt. */
export function PrintReceiptButton({ label, className = "" }: { label: string; className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={`btn btn-primary ${className}`}>
      <PrinterIcon className="h-4 w-4" />
      {label}
    </button>
  );
}
