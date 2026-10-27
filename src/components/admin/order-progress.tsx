import { CheckIcon, CloseIcon } from "@/components/icons";

type Step = { label: string; done: boolean; note?: string };

/**
 * Where an order stands at a glance: placed → confirmed → paid → packed →
 * delivered / collected. Derived from the order's own status fields.
 */
export function OrderProgress({
  status,
  paymentStatus,
  fulfilmentStatus,
  fulfillment,
}: {
  status: string;
  paymentStatus: string;
  fulfilmentStatus: string;
  fulfillment: string;
}) {
  if (status === "cancelled") {
    return (
      <div className="card flex items-center gap-3 border-zinc-200 bg-zinc-50 px-5 py-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-zinc-200 text-zinc-600">
          <CloseIcon className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-ink">Order cancelled</p>
          <p className="text-xs text-muted">Any held stock has been returned to the catalogue.</p>
        </div>
      </div>
    );
  }

  const pickup = fulfillment === "pickup";
  const paidLike = ["paid", "partially-refunded", "refunded"].includes(paymentStatus);
  const packedLike = ["packed", "shipped", "delivered", "collected"].includes(fulfilmentStatus);
  const finished = ["delivered", "collected"].includes(fulfilmentStatus);

  const steps: Step[] = [
    { label: "Placed", done: true },
    { label: "Confirmed", done: status === "confirmed" || status === "completed" },
    {
      label: "Paid",
      done: paidLike,
      note: paymentStatus === "cod-pending" ? "Cash on delivery" : undefined,
    },
    { label: "Packed", done: packedLike },
    {
      label: pickup ? "Collected" : "Delivered",
      done: finished,
      note: fulfilmentStatus === "shipped" ? "On the way" : undefined,
    },
  ];
  const current = steps.findIndex((step) => !step.done);

  return (
    <ol className="card grid grid-cols-5 gap-1 px-3 py-4 sm:px-5" aria-label="Order progress">
      {steps.map((step, index) => {
        const isCurrent = index === current;
        return (
          <li key={step.label} className="relative flex flex-col items-center text-center">
            {/* Connector to the previous step. */}
            {index > 0 && (
              <span
                aria-hidden="true"
                className={`absolute end-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${steps[index - 1].done && step.done ? "bg-emerald-500" : "bg-line"}`}
              />
            )}
            <span
              className={`relative grid h-8 w-8 place-items-center rounded-full text-xs font-bold ring-4 ring-white ${
                step.done
                  ? "bg-emerald-500 text-white"
                  : isCurrent
                    ? "bg-brand text-white shadow-[0_0_0_4px_rgba(241,14,14,0.15)]"
                    : "bg-surface text-faint"
              }`}
            >
              {step.done ? <CheckIcon className="h-4 w-4" /> : index + 1}
            </span>
            <span className={`mt-2 text-[11px] font-semibold sm:text-xs ${step.done || isCurrent ? "text-ink" : "text-faint"}`}>
              {step.label}
            </span>
            <span className="text-[10px] text-muted">
              {step.note ?? (step.done ? "Done" : isCurrent ? "Next" : "")}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
