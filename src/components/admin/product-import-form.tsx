"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowLeftIcon, CheckIcon, DownloadIcon, UploadIcon } from "@/components/icons";
import { importProducts, type ProductImportState } from "@/lib/actions/products";

export function ProductImportForm() {
  const [state, action, pending] = useActionState<ProductImportState, FormData>(importProducts, null);
  const preview = state && "preview" in state ? state.preview : null;
  const done = state && "done" in state ? state.done : null;
  const validPreview = preview && preview.errors.length === 0 && preview.total > 0 ? preview : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/admin/products" className="btn btn-outline">
          <ArrowLeftIcon className="h-4 w-4" />
          Back to products
        </Link>
        <a href="/api/admin/products/template" className="btn btn-outline">
          <DownloadIcon className="h-4 w-4" />
          Download template
        </a>
        <a href="/api/admin/products/export" className="btn btn-outline">
          <DownloadIcon className="h-4 w-4" />
          Export current catalogue
        </a>
      </div>

      {done && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-800">
          <p className="flex items-center gap-2 font-semibold">
            <CheckIcon className="h-4 w-4" />
            Catalogue imported
          </p>
          <p className="mt-1">
            {done.created} product{done.created === 1 ? "" : "s"} created, {done.updated} updated. Inventory
            movements were recorded for stock changes.
          </p>
          <Link href="/admin/products" className="mt-3 inline-flex text-xs font-semibold underline">
            View the catalogue
          </Link>
        </div>
      )}

      {state && "error" in state && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr] xl:items-start">
        <form action={action} className="card p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand/8 text-brand">
              <UploadIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Upload catalogue CSV</h2>
              <p className="mt-1 text-xs text-muted">
                Use the exported column format. Existing products match by slug; new slugs create products.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <label className="label" htmlFor="catalogue-file">
              CSV file
            </label>
            <input
              id="catalogue-file"
              name="file"
              type="file"
              accept=".csv,text/csv"
              className="field file:mr-3 file:rounded-md file:border-0 file:bg-ink file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
            />
            <p className="mt-1 text-[11px] text-faint">Up to 1 MB and 500 rows per import.</p>
          </div>

          <div className="mt-4 rounded-xl border border-line bg-surface px-4 py-3 text-xs leading-relaxed text-muted">
            <p className="font-semibold text-ink">Required columns</p>
            <p className="mt-1 font-mono text-[11px]">name, brand, category, condition, price, stock</p>
            <p className="mt-2">
              Optional: slug, oldPrice, costPrice, storage, color, battery, processor, ram, graphics, screen, description, features, images,
              status, featured. Separate features/images with <span className="font-mono">|</span>.
            </p>
          </div>

          {validPreview && <input type="hidden" name="payload" value={validPreview.payload} />}

          <div className="mt-5 flex flex-wrap gap-2">
            <button type="submit" name="mode" value="preview" className="btn btn-outline" disabled={pending}>
              {pending ? "Checking CSV…" : "Preview import"}
            </button>
            {validPreview && (
              <button type="submit" name="mode" value="commit" className="btn btn-primary" disabled={pending}>
                {pending
                  ? "Importing…"
                  : `Import ${validPreview.creates + validPreview.updates} product${validPreview.creates + validPreview.updates === 1 ? "" : "s"}`}
              </button>
            )}
          </div>
        </form>

        <div className="space-y-5">
          {preview && (
            <section className="card overflow-hidden">
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">Preview</h2>
                <p className="mt-0.5 text-xs text-faint">
                  {preview.creates} new · {preview.updates} update{preview.updates === 1 ? "" : "s"} ·{" "}
                  {preview.total} row{preview.total === 1 ? "" : "s"}
                </p>
              </div>

              {preview.errors.length > 0 ? (
                <div className="max-h-80 overflow-auto px-5 py-4">
                  <p className="text-xs font-semibold text-red-700">
                    Fix these {preview.errors.length} issue{preview.errors.length === 1 ? "" : "s"} before importing:
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-red-600">
                    {preview.errors.slice(0, 50).map((error) => (
                      <li key={error}>• {error}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <>
                  <div className="max-h-80 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-surface/95 text-[10px] uppercase tracking-wider text-faint">
                        <tr>
                          <th className="px-4 py-2 font-semibold">Line</th>
                          <th className="px-3 py-2 font-semibold">Product</th>
                          <th className="px-3 py-2 font-semibold">Action</th>
                          <th className="px-4 py-2 text-right font-semibold">Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {preview.rows.slice(0, 30).map((row) => (
                          <tr key={`${row.line}-${row.slug}`}>
                            <td className="px-4 py-2 text-faint">{row.line}</td>
                            <td className="max-w-[180px] truncate px-3 py-2 font-medium text-ink">{row.name}</td>
                            <td className="px-3 py-2">
                              <span
                                className={`badge ${
                                  row.mode === "create"
                                    ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
                                    : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                                }`}
                              >
                                {row.mode === "create" ? "Create" : "Update"}
                              </span>
                            </td>
                            <td className="px-4 py-2 text-right text-muted">AED {row.price.toLocaleString("en-AE")}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {preview.rows.length > 30 && (
                    <p className="border-t border-line px-4 py-2 text-[11px] text-faint">
                      Showing the first 30 of {preview.rows.length} rows.
                    </p>
                  )}
                </>
              )}
            </section>
          )}

          <section className="card border-brand/20 bg-brand/[0.035] p-5">
            <h2 className="text-sm font-semibold text-ink">Safe import rules</h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
              <li>• The file is validated before any product is written.</li>
              <li>• Existing products are matched by slug and updated in place.</li>
              <li>• Stock changes create inventory ledger movements.</li>
              <li>• The import is logged with the staff account that ran it.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
