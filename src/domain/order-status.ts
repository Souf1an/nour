import type { OrderStatus } from "./types";

/**
 * The order lifecycle. Card orders start `paid`; cash-on-delivery orders start `pending`
 * and are settled by the courier, so they can go straight to `shipped`.
 * Cancelling is only possible before shipping, and it puts the stock back.
 */
const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["paid", "shipped", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export const nextStatuses = (status: OrderStatus): readonly OrderStatus[] => transitions[status];

export const canTransition = (from: OrderStatus, to: OrderStatus) => transitions[from].includes(to);

/** Statuses that hold stock (everything except cancelled). */
export const holdsStock = (status: OrderStatus) => status !== "cancelled";
