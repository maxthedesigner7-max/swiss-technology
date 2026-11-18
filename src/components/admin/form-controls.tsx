"use client";

export function AutoSubmitForm({
  action,
  children,
  className = "",
}: {
  action: (formData: FormData) => void | Promise<void>;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <form
      action={action}
      className={className}
      onChange={(event) => {
        const form = event.currentTarget;
        // Let the new value land before submitting.
        window.requestAnimationFrame(() => form.requestSubmit());
      }}
    >
      {children}
    </form>
  );
}

/**
 * Order status dropdown that saves on change. Cancelling releases the order's
 * stock and can't be undone, so it asks first; a cancelled order is locked.
 */
export function OrderStatusForm({
  action,
  orderId,
  status,
  statuses,
  className = "",
  label = "Order status",
}: {
  action: (formData: FormData) => void | Promise<void>;
  orderId: string;
  /** Names the dropdown for screen readers and voice control, e.g. "Status of order SWT-4RMHK7". */
  label?: string;
  status: string;
  statuses: readonly string[];
  className?: string;
}) {
  const locked = status === "cancelled";

  return (
    <form
      action={action}
      className={className}
      onChange={(event) => {
        const form = event.currentTarget;
        const select = event.target;
        if (
          select instanceof HTMLSelectElement &&
          select.value === "cancelled" &&
          !window.confirm("Cancel this order? Its stock goes back to the catalogue and the order can't be re-opened.")
        ) {
          select.value = status;
          return;
        }
        window.requestAnimationFrame(() => form.requestSubmit());
      }}
    >
      <input type="hidden" name="id" value={orderId} />
      <select
        name="status"
        aria-label={label}
        defaultValue={status}
        disabled={locked}
        title={locked ? "Cancelled orders can't be re-opened" : undefined}
        className="field capitalize disabled:cursor-not-allowed disabled:opacity-60"
      >
        {statuses.map((option) => (
          <option key={option} value={option} className="capitalize">
            {option}
          </option>
        ))}
      </select>
    </form>
  );
}

export function ConfirmButton({
  message,
  children,
  className = "",
  title,
}: {
  message: string;
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type="submit"
      title={title}
      className={className}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
