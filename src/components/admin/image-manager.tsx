"use client";

import Image from "@/components/image";
import { useRef, useState } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  GripIcon,
  ImageIcon,
  StarIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/icons";

const MAX_IMAGES = 8;

export function ImageManager({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dropActive, setDropActive] = useState(false);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [urlValue, setUrlValue] = useState("");

  const full = value.length >= MAX_IMAGES;

  async function uploadFiles(files: File[]) {
    if (!files.length) return;
    setError(null);

    const room = MAX_IMAGES - value.length;
    const accepted = files.slice(0, Math.max(0, room));
    if (accepted.length < files.length) {
      setError(`Up to ${MAX_IMAGES} images per product. ${files.length - accepted.length} were skipped.`);
    }
    if (!accepted.length) return;

    setProgress({ done: 0, total: accepted.length });
    const added: string[] = [];
    const failures: string[] = [];

    for (const [index, file] of accepted.entries()) {
      try {
        const body = new FormData();
        body.append("file", file);
        const response = await fetch("/api/admin/upload", { method: "POST", body });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || typeof data.url !== "string") {
          throw new Error(typeof data.error === "string" ? data.error : `"${file.name}" failed to upload.`);
        }
        added.push(data.url);
      } catch (uploadError) {
        failures.push(uploadError instanceof Error ? uploadError.message : `"${file.name}" failed to upload.`);
      }
      setProgress({ done: index + 1, total: accepted.length });
    }

    if (added.length) onChange([...value, ...added]);
    setProgress(null);
    if (failures.length) setError(failures.join(" "));
    if (inputRef.current) inputRef.current.value = "";
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= value.length || from === to) return;
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  }

  function makePrimary(index: number) {
    move(index, 0);
  }

  function removeAt(index: number) {
    onChange(value.filter((_, position) => position !== index));
  }

  function addFromUrl() {
    const url = urlValue.trim();
    if (!url) return;
    if (!/^(https?:\/\/|\/)/i.test(url)) {
      setError("Paste a full image URL (https://…) or a path starting with /.");
      return;
    }
    if (value.includes(url)) {
      setError("That image is already in the gallery.");
      return;
    }
    setError(null);
    onChange([...value, url]);
    setUrlValue("");
  }

  return (
    <div>
      {/* Drop zone */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!full) setDropActive(true);
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDropActive(false);
          void uploadFiles([...event.dataTransfer.files]);
        }}
        className={`rounded-xl border-2 border-dashed px-5 py-6 text-center transition ${
          dropActive ? "border-brand bg-brand/5" : "border-line bg-surface/60"
        }`}
      >
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-white text-brand ring-1 ring-line">
          <UploadIcon className="h-5 w-5" />
        </span>
        <p className="mt-3 text-sm font-semibold text-ink">
          {progress
            ? `Uploading ${progress.done} of ${progress.total}…`
            : "Drag & drop photos here"}
        </p>
        <p className="mt-1 text-xs text-muted">
          JPG, PNG, WebP, AVIF or GIF up to 10 MB · first image is the cover
        </p>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={full || progress !== null}
          className="btn btn-outline mt-4 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ImageIcon className="h-4 w-4" />
          Choose from your computer
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          multiple
          className="hidden"
          onChange={(event) => {
            void uploadFiles([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />

        {progress && (
          <div className="mx-auto mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-brand transition-all"
              style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
            />
          </div>
        )}

        <p className="mt-3 text-[11px] text-faint">
          {value.length}/{MAX_IMAGES} images · {full ? "remove one to add more" : "tap an image to manage it"}
        </p>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

      {/* Gallery */}
      {value.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {value.map((src, index) => (
            <div
              key={`${src}-${index}`}
              draggable
              onDragStart={() => setDragFrom(index)}
              onDragEnd={() => {
                setDragFrom(null);
                setDragOver(null);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                if (dragOver !== index) setDragOver(index);
              }}
              onDrop={(event) => {
                event.preventDefault();
                event.stopPropagation();
                if (event.dataTransfer.files.length > 0) {
                  setDragOver(null);
                  void uploadFiles([...event.dataTransfer.files]);
                  return;
                }
                if (dragFrom !== null) move(dragFrom, index);
                setDragFrom(null);
                setDragOver(null);
              }}
              className={`group relative overflow-hidden rounded-xl border bg-white transition ${
                dragOver === index && dragFrom !== null
                  ? "border-brand ring-2 ring-brand/30"
                  : index === 0
                    ? "border-brand/40 ring-1 ring-brand/20"
                    : "border-line"
              }`}
            >
              <div className="relative aspect-square bg-surface">
                <Image src={src} alt="" fill sizes="200px" className="object-cover" />
              </div>

              {index === 0 ? (
                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  <StarIcon className="h-3 w-3" /> Cover
                </span>
              ) : (
                <span className="absolute left-2 top-2 hidden cursor-grab rounded-md bg-white/90 p-1 text-faint shadow-sm group-hover:block">
                  <GripIcon className="h-3.5 w-3.5" />
                </span>
              )}

              <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-gradient-to-t from-black/70 to-transparent px-2 pb-2 pt-6 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                {index !== 0 && (
                  <button
                    type="button"
                    onClick={() => makePrimary(index)}
                    title="Use as cover image"
                    aria-label="Use as cover image"
                    className="grid h-7 w-7 place-items-center rounded-md bg-white/95 text-ink transition hover:bg-white"
                  >
                    <StarIcon className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => move(index, index - 1)}
                  disabled={index === 0}
                  title="Move left"
                  aria-label="Move image left"
                  className="grid h-7 w-7 place-items-center rounded-md bg-white/95 text-ink transition hover:bg-white disabled:opacity-40"
                >
                  <ArrowLeftIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, index + 1)}
                  disabled={index === value.length - 1}
                  title="Move right"
                  aria-label="Move image right"
                  className="grid h-7 w-7 place-items-center rounded-md bg-white/95 text-ink transition hover:bg-white disabled:opacity-40"
                >
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeAt(index)}
                  title="Remove image"
                  aria-label="Remove image"
                  className="grid h-7 w-7 place-items-center rounded-md bg-white/95 text-red-600 transition hover:bg-white"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add by URL */}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="url"
          value={urlValue}
          onChange={(event) => setUrlValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addFromUrl();
            }
          }}
          placeholder="…or paste an image URL (https://…)"
          className="field flex-1"
        />
        <button type="button" onClick={addFromUrl} disabled={full} className="btn btn-outline disabled:opacity-50">
          Add URL
        </button>
      </div>

      {value.length > 1 && (
        <button
          type="button"
          onClick={() => onChange(value.slice(0, 1))}
          className="mt-3 text-xs font-medium text-muted transition hover:text-brand"
        >
          Keep only the cover image
        </button>
      )}
    </div>
  );
}
