"use client";

import { PrinterIcon } from "@/components/icons";

export function PrintButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={`btn btn-outline ${className}`}>
      <PrinterIcon className="h-4 w-4" />
      Print
    </button>
  );
}
