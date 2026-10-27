"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { SearchIcon, TrashIcon } from "@/components/icons";
import { savePurchaseOrder, type PurchaseOrderFormState } from "@/lib/actions/purchase-orders";
import { formatAED } from "@/lib/format";

type SupplierOption = { id: string; name: string; active: boolean; paymentTerms: string | null };

export type PurchaseOrderFormValues = {
  id: string;
  supplierId: string | null;
  supplierName: string;
  expectedAt: string;
  notes: string;
  items: {
    productId: string | null;
    productName: string;
    qtyOrdered: number;
    unitCost: number;
  }[];
};

type Suggestion = {
  id: string;
  name: string;
  brand: string | null;
  price: number;
  costPrice: number;
  stock: number;
  status: string;
};

type Line = {
  key: string;
  productId: string;
  name: string;
  qty: number;
  unitCost: number;
};

function toLine(item: PurchaseOrderFormValues["items"][number], index: number): Line | null {
  if (!item.productId) return null;
  return {
    key: `initial-${index}-${item.productId}`,
    productId: item.productId,
    name: item.productName,
    qty: item.qtyOrdered,
    unitCost: item.unitCost,
  };
}

export function PurchaseOrderForm({
  suppliers,
  initial,
  cancelHref,
}: {
  suppliers: SupplierOption[];
  initial?: PurchaseOrderFormValues;
  cancelHref: string;
}) {
  const [state, action, pending] = useActionState<PurchaseOrderFormState, FormData>(savePurchaseOrder, null);
  const [supplierId, setSupplierId] = useState(initial?.supplierId ?? "");
  const [expectedAt, setExpectedAt] = useState(initial?.expectedAt ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [lines, setLines] = useState<Line[]>(
    (initial?.items ?? []).map(toLine).filter((line): line is Line => Boolean(line)),
  );

  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ query: string; items: Suggestion[] } | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(
          `/api/admin/product-search?includeSold=1&q=${encodeURIComponent(term)}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error("Search failed");
        const data = (await response.json()) as { products: Suggestion[] };
        setResult({ query: term, items: data.products });
      } catch {
        if (!controller.signal.aborted) setResult({ query: term, items: [] });
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function addProduct(product: Suggestion) {
    setLines((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (existing) {
        return current.map((line) =>
          line.key === existing.key ? { ...line, qty: Math.min(1000, line.qty + 1) } : line,
        );
      }
      return [
        ...current,
        {
          key: `${product.id}-${Date.now()}`,
          productId: product.id,
          name: product.name,
          qty: 1,
          unitCost: product.costPrice,
        },
      ];
    });
    setQuery("");
    setResult(null);
  }

  function updateLine(key: string, patch: Partial<Line>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  }

  function removeLine(key: string) {
    setLines((current) => current.filter((line) => line.key !== key));
  }

  const units = lines.reduce((sum, line) => sum + line.qty, 0);
  const total = lines.reduce((sum, line) => sum + line.qty * line.unitCost, 0);
  const selectedSupplier = suppliers.find((supplier) => supplier.id === supplierId);
  const editing = Boolean(initial?.id);
  const hasDeletedSupplier = Boolean(initial?.id && !initial.supplierId);
  const searchTerm = query.trim();
  const visibleResults = result && result.query === searchTerm ? result.items : [];
  const awaitingResults = searchTerm.length >= 2 && result?.query !== searchTerm;

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1.65fr_1fr] xl:items-start">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <input
        type="hidden"
        name="items"
        value={JSON.stringify(
          lines.map((line) => ({
            productId: line.productId,
            qty: line.qty,
            unitCost: line.unitCost,
          })),
        )}
      />

      <div className="space-y-6">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Order setup</h2>
              <p className="mt-1 text-xs text-muted">Who is supplying this order, and when do you expect it?</p>
            </div>
            <span className="badge bg-surface text-muted ring-1 ring-line">Draft</span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <label className="label mb-0" htmlFor="po-supplier">
                  Supplier
                </label>
                <Link href="/admin/suppliers/new" className="text-xs font-medium text-brand hover:underline">
                  Add a supplier →
                </Link>
              </div>
              <select
                id="po-supplier"
                name="supplierId"
                className="field mt-1.5"
                value={supplierId}
                onChange={(event) => setSupplierId(event.target.value)}
                required
              >
                <option value="" disabled>
                  Choose a supplier…
                </option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                    {supplier.active ? "" : " (archived)"}
                  </option>
                ))}
              </select>
              {hasDeletedSupplier && (
                <p className="mt-1.5 text-[11px] text-amber-700">
                  The original supplier ({initial?.supplierName ?? "unknown"}) has been deleted. Choose a current supplier to save
                  this draft.
                </p>
              )}
            </div>

            <div>
              <label className="label" htmlFor="po-expected">
                Expected delivery
              </label>
              <input
                id="po-expected"
                name="expectedAt"
                type="date"
                className="field"
                value={expectedAt}
                onChange={(event) => setExpectedAt(event.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="po-terms">
                Payment terms <span className="font-normal text-faint">from supplier</span>
              </label>
              <input
                id="po-terms"
                className="field bg-surface text-muted"
                value={selectedSupplier?.paymentTerms ?? ""}
                readOnly
                tabIndex={-1}
                placeholder={selectedSupplier ? "Not set" : "Set on the supplier record"}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="po-notes">
                Notes
              </label>
              <textarea
                id="po-notes"
                name="notes"
                rows={3}
                className="field resize-y"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Agreed price, delivery instructions, invoice reference…"
              />
            </div>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Order lines</h2>
              <p className="mt-1 text-xs text-muted">
                Search the catalogue — sold-out listings are included — then set quantity and agreed cost.
              </p>
            </div>
            <p className="text-xs text-muted">
              {lines.length} line{lines.length === 1 ? "" : "s"} · {units} unit{units === 1 ? "" : "s"}
            </p>
          </div>

          {lines.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-line bg-surface/60 px-4 py-8 text-center">
              <p className="text-sm font-medium text-ink">No products yet</p>
              <p className="mt-1 text-xs text-faint">Use the search below to add the first line.</p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {lines.map((line) => (
                <div key={line.key} className="rounded-xl border border-line p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{line.name}</p>
                      <p className="mt-0.5 text-[11px] text-faint">
                        {formatAED(line.unitCost)} per unit · line {formatAED(line.unitCost * line.qty)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLine(line.key)}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line text-muted transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Remove ${line.name}`}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor={`qty-${line.key}`}>
                        Quantity
                      </label>
                      <input
                        id={`qty-${line.key}`}
                        type="number"
                        min={1}
                        max={1000}
                        step={1}
                        className="field"
                        value={line.qty}
                        onChange={(event) =>
                          updateLine(line.key, {
                            qty: Math.max(1, Math.min(1000, Math.round(Number(event.target.value) || 1))),
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor={`cost-${line.key}`}>
                        Unit cost (AED)
                      </label>
                      <input
                        id={`cost-${line.key}`}
                        type="number"
                        min={0}
                        step={1}
                        className="field"
                        value={line.unitCost}
                        onChange={(event) =>
                          updateLine(line.key, {
                            unitCost: Math.max(0, Math.round(Number(event.target.value) || 0)),
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="relative mt-4">
            <label className="label" htmlFor="po-product-search">
              Add a product
            </label>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                id="po-product-search"
                className="field pl-9"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name, brand or slug…"
                autoComplete="off"
              />
            </div>

            {searchTerm.length >= 2 && (
              <div className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-line bg-white shadow-lg">
                {(searching || awaitingResults) && <p className="px-3 py-2.5 text-xs text-faint">Searching…</p>}
                {!searching && !awaitingResults && visibleResults.length === 0 && (
                  <p className="px-3 py-2.5 text-xs text-faint">No products match that search.</p>
                )}
                {visibleResults.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addProduct(product)}
                    className="flex w-full items-center justify-between gap-3 border-b border-line px-3 py-2.5 text-left transition last:border-0 hover:bg-surface"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink">{product.name}</span>
                      <span className="block text-[11px] text-faint">
                        {product.brand ?? "—"} · {product.stock} on hand
                        {product.status === "sold" ? " · sold out" : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-muted">
                      {formatAED(product.costPrice)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="space-y-6 xl:sticky xl:top-6">
        <section className="card p-5 sm:p-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Summary</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Supplier</dt>
              <dd className="max-w-[60%] truncate text-right font-medium text-ink">
                {selectedSupplier?.name ?? initial?.supplierName ?? "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Lines</dt>
              <dd className="font-medium text-ink">{lines.length}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Units</dt>
              <dd className="font-medium text-ink">{units}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
              <dt className="font-semibold text-ink">Order value</dt>
              <dd className="text-lg font-bold text-ink">{formatAED(total)}</dd>
            </div>
          </dl>
          <p className="mt-4 rounded-lg bg-surface px-3 py-2 text-[11px] leading-relaxed text-faint">
            Saving a draft does not move stock. Stock, weighted cost and the ledger update when you receive the
            delivery.
          </p>
        </section>

        {state?.error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={pending || suppliers.length === 0}
          >
            {pending ? "Saving…" : editing ? "Save purchase order" : "Create purchase order"}
          </button>
          <Link href={cancelHref} className="btn btn-outline w-full">
            Cancel
          </Link>
          {suppliers.length === 0 && (
            <p className="text-center text-xs text-amber-700">
              Add a supplier before creating a purchase order.
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
