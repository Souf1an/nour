import { describe, expect, it } from "vitest";
import type { Order } from "@/domain/types";
import { change, dashboardStats } from "./admin-stats";

const NOW = new Date(2026, 11, 5, 15, 0);

function order(daysAgo: number, totalBase: number, extra: Partial<Order> = {}): Order {
  const createdAt = new Date(NOW.getTime() - daysAgo * 86_400_000).toISOString();
  return {
    id: `o${daysAgo}${totalBase}`,
    number: `NR-${daysAgo}`,
    userId: null,
    email: "a@example.com",
    status: "paid",
    paymentMethod: "card",
    card: null,
    locale: "en",
    currency: "EUR",
    fxRate: 0.1,
    lines: [
      {
        productSlug: "leather-belt",
        variantId: "v",
        sku: "S",
        name: { en: "Belt", fr: "Ceinture", ar: "حزام" },
        colorName: { en: "", fr: "", ar: "" },
        size: "ONE",
        image: "",
        unitPrice: totalBase / 10,
        quantity: 1,
      },
    ],
    subtotal: totalBase / 10,
    shipping: 0,
    total: totalBase / 10,
    totalBase,
    shippingZone: "MA",
    address: { fullName: "A", phone: "1", line1: "x", city: "y", country: "MA" },
    createdAt,
    events: [],
    ...extra,
  };
}

describe("dashboardStats", () => {
  it("sums the period in MAD, ignores cancelled orders and compares with the previous one", () => {
    const stats = dashboardStats(
      [
        order(0, 100_000),
        order(10, 50_000, { status: "pending" }),
        order(12, 999_999, { status: "cancelled" }),
        order(40, 75_000, { status: "delivered" }),
      ],
      NOW,
    );
    expect(stats.revenue).toBe(150_000);
    expect(stats.orders).toBe(2);
    expect(stats.averageOrder).toBe(75_000);
    expect(stats.previousRevenue).toBe(75_000);
    expect(stats.toFulfil).toBe(2);
    expect(stats.series).toHaveLength(30);
    expect(stats.series.at(-1)!.revenue).toBe(100_000);
    expect(stats.topProducts[0]).toMatchObject({
      slug: "leather-belt",
      units: 2,
      revenue: 150_000,
    });
  });

  it("reports no change when there is nothing to compare with", () => {
    expect(change(10, 0)).toBeNull();
    expect(change(15, 10)).toBeCloseTo(0.5);
  });
});
