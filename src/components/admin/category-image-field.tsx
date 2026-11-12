"use client";

import { useRef, useState } from "react";
import Image from "@/components/image";

/** One optional photo (a category tile, a home banner): upload, preview, remove. Submits as `image`. */
export function CategoryImageField({
  initial,
  label,
  placeholder = "Newest product photo",
  onChange,
}: {
  initial: string | null;
  label: string;
  /** Shown in the empty preview box. */
  placeholder?: string;
  onChange?: (url: string) => void;
}) {
  const [value, setStoredValue] = useState(initial ?? "");
  const setValue = (url: string) => {
    setStoredValue(url);
    onChange?.(url);
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/upload", { method: "POST", body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.url !== "string") {
        throw new Error(typeof data.error === "string" ? data.error : "Upload failed.");
      }
      setValue(data.url);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <input type="hidden" name="image" value={value} />
      <div className="flex items-center gap-3">
        <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
          {value ? (
            <Image src={value} alt="" fill sizes="80px" className="object-cover" />
          ) : (
            <span className="grid h-full place-items-center px-1 text-center text-[10px] leading-tight text-faint">
              {placeholder}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink-soft transition hover:border-ink/20 hover:text-ink"
          >
            {busy ? "Uploading…" : value ? "Change photo" : "Upload photo"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => setValue("")}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-muted transition hover:text-red-600"
            >
              Remove
            </button>
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        aria-label={label}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
