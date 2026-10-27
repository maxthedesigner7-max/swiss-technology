"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MinusIcon, PlusIcon, SearchIcon, TrashIcon } from "@/components/icons";
import { editOrder, type OrderEditState } from "@/lib/actions/orders";
import { formatAED } from "@/lib/format";
import { displaySerial } from "@/lib/unit-meta";

export type EditableLine = {
  key: string;
  orderItemId?: string;
  productId?: string;
  name: string;
  price: number;
  qty: number;
  serials?: string[];
  tracked?: boolean;
  missingSerial?: boolean;
};

type Suggestion = { id: string; name: string; brand: string | null; price: number; stock: number };

export function OrderItemsCard({
  orderId,
  items,
  deliveryFee,
  editable,
}: {
  orderId: string;
  items: EditableLine[];
  deliveryFee: number;
  editable: boolean;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <h2 className="text-sm font-semibold text-ink">Items</h2>
        {editable && !editing && (
          <button type="button" onClick={() => setEditing(true)} className="btn btn-outline px-3 py-1.5 text-xs">
            Edit order
          </button>
        )}
      </div>

      {editing ? (
        <Editor
          orderId={orderId}
          items={items}
          deliveryFee={deliveryFee}
          onDone={() => setEditing(false)}
        />
      ) : (
        <Summary items={items} deliveryFee={deliveryFee} />
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- *
 * Read-only summary
 * ---------------------------------------------------------------- */

function Summary({ items, deliveryFee }: { items: EditableLine[]; deliveryFee: number }) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const total = subtotal + deliveryFee;
  const unitCount = items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <>
      <div className="flex items-center justify-between border-b border-line bg-surface/60 px-5 py-2 text-xs text-faint">
        <span>
          {items.length} line{items.length === 1 ? "" : "s"}
        </span>
        <span>
          {unitCount} unit{unitCount === 1 ? "" : "s"}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line bg-surface/70 text-left text-[11px] uppercase tracking-wider text-faint">
              <th className="px-5 py-3 font-semibold">Device</th>
              <th className="px-4 py-3 font-semibold">Unit price</th>
              <th className="px-4 py-3 font-semibold">Qty</th>
              <th className="px-4 py-3 text-right font-semibold">Line total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((item) => (
              <tr key={item.key}>
                <td className="px-5 py-3 font-medium text-ink">
                  {item.productId ? (
                    <Link href={`/admin/products/${item.productId}`} className="transition hover:text-brand">
                      {item.name}
                    </Link>
                  ) : (
                    <>
                      {item.name} <span className="ml-2 text-[11px] text-faint">(removed)</span>
                    </>
                  )}
                  {item.tracked && (
                    <p className="mt-1 text-[11px] font-normal">
                      {item.serials && item.serials.length > 0 ? (
                        <span className="font-mono text-muted">
                          Serial{item.serials.length > 1 ? "s" : ""}:{" "}
                          {item.serials.map((serial) => displaySerial(serial)).join(", ")}
                        </span>
                      ) : item.missingSerial ? (
                        <span className="text-amber-600">No serial recorded yet</span>
                      ) : null}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 text-muted">{formatAED(item.price)}</td>
                <td className="px-4 py-3 text-ink">{item.qty}</td>
                <td className="px-4 py-3 text-right font-semibold text-ink">{formatAED(item.price * item.qty)}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-6 text-center text-sm text-muted">
                  This order has no items left.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <dl className="space-y-2 border-t border-line px-5 py-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">Subtotal</dt>
          <dd className="font-medium text-ink">{formatAED(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Delivery</dt>
          <dd className="font-medium text-ink">{deliveryFee === 0 ? "Free" : formatAED(deliveryFee)}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-2 text-base">
          <dt className="font-semibold text-ink">Total</dt>
          <dd className="font-bold text-ink">{formatAED(total)}</dd>
        </div>
      </dl>
    </>
  );
}

/* ---------------------------------------------------------------- *
 * Editor
 * ---------------------------------------------------------------- */

function Editor({
  orderId,
  items,
  deliveryFee,
  onDone,
}: {
  orderId: string;
  items: EditableLine[];
  deliveryFee: number;
  onDone: () => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<OrderEditState, FormData>(editOrder, null);
  const [lines, setLines] = useState<EditableLine[]>(items);
  const [fee, setFee] = useState(String(deliveryFee));
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ query: string; items: Suggestion[] } | null>(null);
  const [searching, setSearching] = useState(false);
  // Draft text for the quantity boxes, so a half-typed value is not overwritten
  // by the model and typing after a clear does not concatenate digits.
  const [qtyDrafts, setQtyDrafts] = useState<Record<string, string>>({});
  const savedRef = useRef(false);

  const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const feeNumber = Math.max(0, Math.round(Number(fee) || 0));
  const total = subtotal + feeNumber;

  useEffect(() => {
    if (!state || !("ok" in state) || savedRef.current) return;
    savedRef.current = true;
    router.refresh();
    onDone();
  }, [state, router, onDone]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/admin/product-search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        const data = (await response.json()) as { products?: Suggestion[] };
        setResult({ query: trimmed, items: data.products ?? [] });
      } catch {
        /* aborted */
      } finally {
        setSearching(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const addProduct = (product: Suggestion) => {
    setLines((current) => {
      const existing = current.find((line) => line.productId === product.id && line.orderItemId);
      if (existing) {
        return current.map((line) => (line === existing ? { ...line, qty: line.qty + 1 } : line));
      }
      return [
        ...current,
        { key: `new-${product.id}`, productId: product.id, name: product.name, price: product.price, qty: 1 },
      ];
    });
    setQuery("");
    setResult(null);
  };

  const setQty = (key: string, qty: number) => {
    setLines((current) =>
      Math.floor(qty) <= 0
        ? current.filter((line) => line.key !== key)
        : current.map((line) => (line.key === key ? { ...line, qty: Math.floor(qty) } : line)),
    );
  };

  const clearQtyDraft = (key: string) => {
    setQtyDrafts((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const error = state && "error" in state ? state.error : null;
  const trimmedQuery = query.trim();
  const showSearch = trimmedQuery.length >= 2;
  const visibleResults = result && result.query === trimmedQuery ? result.items : [];
  const searchingNow = showSearch && (result?.query !== trimmedQuery || searching);

  return (
    <form action={formAction} className="space-y-0">
      <input type="hidden" name="id" value={orderId} />
      <input
        type="hidden"
        name="items"
        value={JSON.stringify(
          lines.map((line) => ({ orderItemId: line.orderItemId, productId: line.productId, qty: line.qty })),
        )}
      />

      <ul className="divide-y divide-line">
        {lines.map((line) => (
          <li key={line.key} className="flex items-center gap-3 px-5 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{line.name}</p>
              <p className="text-xs text-faint">
                {formatAED(line.price)} each{line.orderItemId ? "" : " · new line"}
              </p>
            </div>

            <div className="flex items-center rounded-lg border border-line bg-white">
              <button
                type="button"
                onClick={() => {
                  setQty(line.key, line.qty - 1);
                  clearQtyDraft(line.key);
                }}
                className="grid h-8 w-7 place-items-center text-muted transition hover:text-ink"
                aria-label="Decrease quantity"
              >
                <MinusIcon className="h-3.5 w-3.5" />
              </button>
              <input
                value={qtyDrafts[line.key] ?? String(line.qty)}
                onChange={(event) => {
                  const raw = event.target.value;
                  setQtyDrafts((current) => ({ ...current, [line.key]: raw }));
                  const parsed = Number(raw);
                  if (raw.trim() !== "" && Number.isFinite(parsed) && parsed >= 1) {
                    setQty(line.key, Math.floor(parsed));
                  }
                }}
                onBlur={() => clearQtyDraft(line.key)}
                onFocus={(event) => event.currentTarget.select()}
                inputMode="numeric"
                className="h-8 w-9 border-x border-line bg-transparent text-center text-sm text-ink focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setQty(line.key, line.qty + 1);
                  clearQtyDraft(line.key);
                }}
                className="grid h-8 w-7 place-items-center text-muted transition hover:text-ink"
                aria-label="Increase quantity"
              >
                <PlusIcon className="h-3.5 w-3.5" />
              </button>
            </div>

            <span className="w-20 text-right text-sm font-semibold text-ink">
              {formatAED(line.price * line.qty)}
            </span>

            <button
              type="button"
              onClick={() => {
                setQty(line.key, 0);
                clearQtyDraft(line.key);
              }}
              className="grid h-8 w-8 place-items-center rounded-lg text-faint transition hover:bg-red-50 hover:text-red-600"
              aria-label={`Remove ${line.name}`}
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </li>
        ))}
        {lines.length === 0 && (
          <li className="px-5 py-6 text-center text-sm text-muted">No items — search below to add a device.</li>
        )}
      </ul>

      <div className="border-t border-line px-5 py-4">
        <label className="label" htmlFor="order-product-search">
          Add a device
        </label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <input
            id="order-product-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the catalogue by name, brand or slug…"
            className="field pl-9"
            autoComplete="off"
          />
        </div>

        {showSearch && (
          <div className="mt-2 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
            {visibleResults.map((product) => {
              const inStock = product.stock > 0;
              return (
                <button
                  key={product.id}
                  type="button"
                  disabled={!inStock}
                  onClick={() => addProduct(product)}
                  className="flex w-full items-center justify-between gap-3 border-b border-line px-4 py-2.5 text-left text-sm transition last:border-0 enabled:hover:bg-surface disabled:opacity-50"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{product.name}</span>
                    <span className="block text-xs text-faint">
                      {product.brand ?? "—"} · {inStock ? `${product.stock} in stock` : "out of stock"}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-ink">{formatAED(product.price)}</span>
                </button>
              );
            })}
            {searchingNow && <p className="px-4 py-3 text-sm text-muted">Searching…</p>}
            {!searchingNow && visibleResults.length === 0 && (
              <p className="px-4 py-3 text-sm text-muted">No matching devices.</p>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-4 border-t border-line bg-surface/50 px-5 py-4 sm:grid-cols-[1fr_auto]">
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Subtotal</span>
            <span className="font-medium text-ink">{formatAED(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="order-delivery-fee" className="text-muted">
              Delivery fee
            </label>
            <input
              id="order-delivery-fee"
              name="deliveryFee"
              value={fee}
              onChange={(event) => setFee(event.target.value)}
              inputMode="numeric"
              className="field w-24 py-1.5 text-right"
            />
          </div>
          <div className="flex justify-between border-t border-line pt-2 text-base">
            <span className="font-semibold text-ink">Total</span>
            <span className="font-bold text-ink">{formatAED(total)}</span>
          </div>
        </div>

        <div className="flex items-start justify-end gap-2 sm:items-end">
          <button type="button" onClick={onDone} className="btn btn-outline text-sm">
            Cancel
          </button>
          <button type="submit" disabled={pending} className="btn btn-primary text-sm disabled:opacity-60">
            {pending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>

      {error && (
        <p className="border-t border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700">{error}</p>
      )}
      <p className="border-t border-line px-5 py-3 text-[11px] text-faint">
        Stock is adjusted automatically: removed lines go back to the catalogue, added lines are taken from it.
      </p>
    </form>
  );
}
