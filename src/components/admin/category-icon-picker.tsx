"use client";

import { useState } from "react";
import { CategoryGlyph } from "@/components/icons";
import { CATEGORY_ICON_OPTIONS } from "@/lib/category-list";

/**
 * Visual icon picker for a category section. Submits as `icon` (empty string
 * means Auto, where the storefront picks the icon from the slug/name).
 */
export function CategoryIconPicker({
  name = "icon",
  value,
  onChange,
  previewKey = "",
  previewName = "",
}: {
  name?: string;
  value?: string | null;
  onChange?: (next: string) => void;
  previewKey?: string;
  previewName?: string;
}) {
  const [internal, setInternal] = useState(value ?? "");
  const isControlled = onChange !== undefined;
  const selected = isControlled ? (value ?? "") : internal;
  const [open, setOpen] = useState(false);

  const select = (next: string) => {
    if (!isControlled) setInternal(next);
    onChange?.(next);
    setOpen(false);
  };

  const activeOption = CATEGORY_ICON_OPTIONS.find((entry) => entry.key === selected) ?? CATEGORY_ICON_OPTIONS[0];

  return (
    <div className="relative">
      <input type="hidden" name={name} value={selected} />
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 text-sm text-ink transition hover:border-ink/25"
      >
        <span className="flex items-center gap-2.5 truncate">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-brand/10 text-brand">
            <CategoryGlyph categoryKey={previewKey} name={previewName} icon={selected || null} className="h-3.5 w-3.5" />
          </span>
          <span className="truncate font-medium">{activeOption.label}</span>
          {selected === "" && <span className="text-xs text-faint">(smart match)</span>}
        </span>
        <span className="text-xs font-semibold text-muted">{open ? "Close" : "Choose"}</span>
      </button>

      {open && (
        <div className="mt-2 grid grid-cols-4 gap-1.5 rounded-xl border border-line bg-surface/60 p-2 sm:grid-cols-5">
          {CATEGORY_ICON_OPTIONS.map((option) => {
            const on = selected === option.key;
            return (
              <button
                key={option.key || "auto"}
                type="button"
                onClick={() => select(option.key)}
                className={`flex flex-col items-center gap-1 rounded-lg border px-1.5 py-2 text-[11px] font-medium transition ${
                  on
                    ? "border-brand bg-brand/10 text-brand"
                    : "border-transparent bg-white text-ink-soft hover:border-line hover:text-ink"
                }`}
              >
                <CategoryGlyph categoryKey={previewKey} name={previewName} icon={option.key || null} className="h-4 w-4" />
                <span className="max-w-full truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
