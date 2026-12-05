import { describe, expect, it } from "vitest";
import { canTransition, nextStatuses } from "./order-status";

describe("order lifecycle", () => {
  it("allows the normal flows and nothing after the end", () => {
    expect(canTransition("paid", "shipped")).toBe(true);
    expect(canTransition("pending", "shipped")).toBe(true); // cash on delivery
    expect(canTransition("shipped", "cancelled")).toBe(false);
    expect(nextStatuses("delivered")).toEqual([]);
    expect(nextStatuses("cancelled")).toEqual([]);
  });
});
