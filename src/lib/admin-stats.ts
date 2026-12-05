/**
 * Back-office figures, computed from orders. Pure so it can be tested; amounts are in
 * MAD centimes (each order's `totalBase`), so mixed-currency orders add up correctly.
 */
import type { Localized, Minor, Order } from "@/domain/types";

const DAY = 86_400_000;

/** Local calendar day key, e.g. "2026-12-05". */
export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export type DayPoint = { day: string; revenue: Minor; orders: number };
export type TopProduct = { slug: string; name: Localized; units: number; revenue: Minor };

export type DashboardStats = {
  revenue: Minor;
  previousRevenue: Minor;
  orders: number;
  previousOrders: number;
  averageOrder: Minor;
  /** Pending or paid: waiting to be shipped. */
  toFulfil: number;
  series: DayPoint[];
  topProducts: TopProduct[];
};

/** Figures for the last `days` days (today included) against the `days` before. */
export function dashboardStats(orders: readonly Order[], now: Date, days = 30): DashboardStats {
  const end = startOfDay(now) + DAY;
  const start = end - days * DAY;
  const previousStart = start - days * DAY;
  const live = orders.filter((o) => o.status !== "cancelled");
  const between = (from: number, to: number) =>
    live.filter((o) => {
      const t = new Date(o.createdAt).getTime();
      return t >= from && t < to;
    });

  const current = between(start, end);
  const previous = between(previousStart, start);
  const sum = (list: Order[]) => list.reduce((total, o) => total + o.totalBase, 0);

  const series: DayPoint[] = Array.from({ length: days }, (_, i) => ({
    day: dayKey(new Date(start + i * DAY + DAY / 2)),
    revenue: 0,
    orders: 0,
  }));
  const byDay = new Map(series.map((point) => [point.day, point]));
  for (const order of current) {
    const point = byDay.get(dayKey(new Date(order.createdAt)));
    if (!point) continue;
    point.revenue += order.totalBase;
    point.orders += 1;
  }

  const products = new Map<string, TopProduct>();
  for (const order of current) {
    for (const line of order.lines) {
      const entry = products.get(line.productSlug) ?? {
        slug: line.productSlug,
        name: line.name,
        units: 0,
        revenue: 0,
      };
      entry.units += line.quantity;
      entry.revenue += Math.round((line.unitPrice * line.quantity) / order.fxRate);
      products.set(line.productSlug, entry);
    }
  }

  const revenue = sum(current);
  return {
    revenue,
    previousRevenue: sum(previous),
    orders: current.length,
    previousOrders: previous.length,
    averageOrder: current.length ? Math.round(revenue / current.length) : 0,
    toFulfil: orders.filter((o) => o.status === "pending" || o.status === "paid").length,
    series,
    topProducts: [...products.values()]
      .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
      .slice(0, 5),
  };
}

/** Relative change, or null when there's nothing to compare with. */
export const change = (current: number, previous: number) =>
  previous === 0 ? null : (current - previous) / previous;
