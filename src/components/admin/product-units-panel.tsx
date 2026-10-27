"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { TrashIcon } from "@/components/icons";
import { deleteProductUnit, saveProductUnit } from "@/lib/actions/products";
import { daysOnHand } from "@/lib/ageing";
import {
  isPlaceholderSerial,
  PENDING_SERIAL_LABEL,
  UNIT_EDITABLE_STATUSES,
  UNIT_STATUS_LABELS,
  UNIT_STATUS_STYLES,
} from "@/lib/unit-meta";

export type ProductUnitRow = {
  id: string;
  serial: string;
  status: string;
  condition: string | null;
  costPrice: number | null;
  note: string | null;
  stockedAt: string;
  soldOn: { reference: string; orderId: string } | null;
};

const CONDITIONS = ["Like New", "Excellent", "Good", "Fair"];

export function ProductUnitsPanel({
  productId,
  units,
  stock,
}: {
  productId: string;
  units: ProductUnitRow[];
  stock: number;
}) {
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok?: string; error?: string } | null>(null);
  const [editing, setEditing] = useState<ProductUnitRow | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const serialRef = useRef<HTMLInputElement>(null);
  const conditionRef = useRef<HTMLSelectElement>(null);
  const costRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLSelectElement>(null);
  const noteRef = useRef<HTMLInputElement>(null);

  const inStock = units.filter((unit) => unit.status === "in_stock").length;
  const sold = units.filter((unit) => unit.status === "sold").length;
  const faulty = units.filter((unit) => unit.status === "faulty").length;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("productId", productId);

    startTransition(async () => {
      const result = await saveProductUnit(null, formData);
      if (!result) return;
      if ("ok" in result) {
        form.reset();
        setEditing(null);
        setFeedback({ ok: result.message });
      } else {
        setFeedback({ error: result.error });
      }
    });
  };

  const startEdit = (unit: ProductUnitRow) => {
    setFeedback(null);
    setEditing(unit);
    if (serialRef.current) serialRef.current.value = unit.serial;
    if (conditionRef.current) conditionRef.current.value = unit.condition ?? "";
    if (costRef.current) costRef.current.value = unit.costPrice ? String(unit.costPrice) : "";
    if (statusRef.current) statusRef.current.value = unit.status;
    if (noteRef.current) noteRef.current.value = unit.note ?? "";
    serialRef.current?.focus();
  };

  const cancelEdit = () => {
    setEditing(null);
    formRef.current?.reset();
  };

  const remove = (unitId: string) => {
    setFeedback(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("unitId", unitId);
      const result = await deleteProductUnit(formData);
      if (result?.error) setFeedback({ error: result.error });
    });
  };

  return (
    <section className="card mt-6 overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">Devices</h2>
          <p className="mt-0.5 text-xs text-faint">
            {units.length} recorded · {inStock} in stock · {sold} sold · {faulty} faulty
            {inStock !== stock && (
              <span className="text-amber-600">
                {" "}
                · {stock} unit{stock === 1 ? "" : "s"} of stock on hand
              </span>
            )}
          </p>
        </div>
      </div>

      {units.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-surface/70 text-left text-[11px] uppercase tracking-wider text-faint">
                <th className="px-5 py-2.5 font-semibold">Serial / IMEI</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Condition</th>
                <th className="px-4 py-2.5 font-semibold">Cost</th>
                <th className="px-4 py-2.5 font-semibold">Sold on</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {units.map((unit) => (
                <tr key={unit.id} className="transition hover:bg-surface/50">
                  <td className="px-5 py-2.5">
                    <p className="font-mono text-xs text-ink">
                      {isPlaceholderSerial(unit.serial) ? (
                        <span className="text-amber-600">{PENDING_SERIAL_LABEL}</span>
                      ) : (
                        unit.serial
                      )}
                    </p>
                    {isPlaceholderSerial(unit.serial) && (
                      <p className="mt-0.5 text-[11px] text-faint">
                        {unit.serial} · add the IMEI with Edit
                      </p>
                    )}
                    {unit.note && !isPlaceholderSerial(unit.serial) && (
                      <p className="mt-0.5 text-[11px] text-faint">{unit.note}</p>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`badge ${UNIT_STATUS_STYLES[unit.status] ?? "bg-zinc-100 text-zinc-600"}`}>
                      {UNIT_STATUS_LABELS[unit.status] ?? unit.status}
                    </span>
                    <p className="mt-1 text-[11px] text-faint">
                      {daysOnHand(new Date(unit.stockedAt))} days in stock
                    </p>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted">{unit.condition ?? "—"}</td>
                  <td className="px-4 py-2.5 text-xs text-muted">
                    {unit.costPrice ? `AED ${unit.costPrice.toLocaleString("en-AE")}` : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    {unit.soldOn ? (
                      <Link
                        href={`/admin/orders/${unit.soldOn.orderId}`}
                        className="font-medium text-brand hover:underline"
                      >
                        {unit.soldOn.reference}
                      </Link>
                    ) : (
                      <span className="text-faint">—</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {unit.soldOn ? (
                      <span className="text-[11px] text-faint">On an order</span>
                    ) : (
                      <div className="flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => startEdit(unit)}
                          className="text-xs font-semibold text-ink-soft transition hover:text-brand"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(unit.id)}
                          disabled={pending}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-muted transition hover:text-red-600 disabled:opacity-50"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form ref={formRef} onSubmit={submit} className="border-t border-line px-5 py-4">
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="unitId" value={editing?.id ?? ""} />
        <p className="text-xs font-semibold uppercase tracking-wider text-faint">
          {editing ? `Edit device · ${editing.serial}` : "Add a device"}
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="unit-serial">
              Serial / IMEI
            </label>
            <input
              id="unit-serial"
              name="serial"
              ref={serialRef}
              className="field font-mono"
              placeholder="e.g. 356938035643809"
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="unit-condition">
              Condition
            </label>
            <select id="unit-condition" name="condition" ref={conditionRef} className="field" defaultValue="">
              <option value="">As listed</option>
              {CONDITIONS.map((condition) => (
                <option key={condition} value={condition}>
                  {condition}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="unit-cost">
              Unit cost (AED)
            </label>
            <input
              id="unit-cost"
              name="costPrice"
              ref={costRef}
              type="number"
              min="0"
              step="1"
              className="field"
              placeholder="Optional"
            />
          </div>
          <div>
            <label className="label" htmlFor="unit-status">
              Status
            </label>
            <select id="unit-status" name="status" ref={statusRef} className="field" defaultValue="in_stock">
              {UNIT_EDITABLE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {UNIT_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="label" htmlFor="unit-note">
              Note
            </label>
            <input
              id="unit-note"
              name="note"
              ref={noteRef}
              className="field"
              placeholder="Optional — e.g. battery 92%, small scratch on the lid"
            />
          </div>
        </div>

        {feedback?.error && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {feedback.error}
          </p>
        )}
        {feedback?.ok && (
          <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {feedback.ok}
          </p>
        )}

        <div className="mt-4 flex items-center gap-3">
          <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-60">
            {pending ? "Saving…" : editing ? "Save device" : "Add device"}
          </button>
          {editing && (
            <button type="button" onClick={cancelEdit} className="btn btn-outline">
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
