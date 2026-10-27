"use client";

export function BulkSelectAll({ label = "Select all products" }: { label?: string }) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      title={label}
      className="h-4 w-4 rounded border-line accent-[#f10e0e]"
      onChange={(event) => {
        const checked = event.currentTarget.checked;
        document
          .querySelectorAll<HTMLInputElement>("input.product-select")
          .forEach((input) => {
            input.checked = checked;
          });
        event.currentTarget.indeterminate = false;
      }}
    />
  );
}
