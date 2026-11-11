/**
 * The customer-facing view of where an order is. Staff track two fields
 * (order status and fulfilment status); customers see one simple timeline.
 */

export type TrackingStepKey =
  | "placed"
  | "confirmed"
  | "packed"
  | "ready"
  | "shipped"
  | "delivered"
  | "collected";

export type TrackingStep = { key: TrackingStepKey; done: boolean; current: boolean };

export type OrderTracking = { cancelled: boolean; steps: TrackingStep[] };

export function orderTracking(order: {
  status: string;
  fulfilmentStatus: string;
  fulfillment: string;
}): OrderTracking {
  const { status, fulfilmentStatus: fs } = order;
  const completed = status === "completed";
  const finished = completed || fs === "delivered" || fs === "collected";
  const shipped = finished || fs === "shipped";
  const packed = shipped || fs === "packed";
  const confirmed = packed || status === "confirmed";

  const plan: [TrackingStepKey, boolean][] =
    order.fulfillment === "pickup"
      ? [
          ["placed", true],
          ["confirmed", confirmed],
          ["ready", packed],
          ["collected", finished],
        ]
      : [
          ["placed", true],
          ["confirmed", confirmed],
          ["packed", packed],
          ["shipped", shipped],
          ["delivered", finished],
        ];

  const lastDone = plan.reduce((last, [, done], index) => (done ? index : last), 0);
  return {
    cancelled: status === "cancelled",
    steps: plan.map(([key, done], index) => ({ key, done, current: index === lastDone })),
  };
}
