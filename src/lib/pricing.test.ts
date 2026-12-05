import { describe, expect, it } from "vitest";
import { defaultExchangeRates as rates, productBySlug, shippingZones } from "@/data";
import {
  canPayCashOnDelivery,
  computeTotals,
  convert,
  formatMoney,
  shippingCostMad,
  zoneForCountry,
} from "./pricing";

const morocco = zoneForCountry(shippingZones, "MA");
const international = zoneForCountry(shippingZones, "FR");
/** Normalise Intl's (narrow) no-break spaces for readable assertions. */
const plain = (s: string) => s.replace(/[  ]/g, " ");

describe("convert", () => {
  it("leaves MAD untouched", () => {
    expect(convert(349_000, "MAD", rates)).toBe(349_000);
  });

  it("converts and rounds to whole units", () => {
    // 3 490 MAD × 0.0925 = 322.825 EUR → 323 EUR
    expect(convert(349_000, "EUR", rates)).toBe(32_300);
    // 3 490 MAD × 0.1005 = 350.745 USD → 351 USD
    expect(convert(349_000, "USD", rates)).toBe(35_100);
  });

  it("supports finer rounding steps", () => {
    const centRates = rates.map((r) => ({ ...r, rounding: 1 }));
    expect(convert(349_000, "EUR", centRates)).toBe(32_283); // 322.825 → 322.83
  });
});

describe("shipping zones", () => {
  it("matches listed countries and falls back to the rest-of-world zone", () => {
    expect(morocco.code).toBe("MA");
    expect(zoneForCountry(shippingZones, "ma").code).toBe("MA");
    expect(international.code).toBe("INTL");
    expect(zoneForCountry(shippingZones, "JP").code).toBe("INTL");
  });

  it("is free at or above the threshold", () => {
    expect(shippingCostMad(morocco, 99_999)).toBe(3_500);
    expect(shippingCostMad(morocco, 100_000)).toBe(0);
    expect(shippingCostMad(morocco, 0)).toBe(0);
  });

  it("allows cash on delivery only in Morocco, in dirhams", () => {
    expect(canPayCashOnDelivery(morocco, "MAD")).toBe(true);
    expect(canPayCashOnDelivery(morocco, "EUR")).toBe(false);
    expect(canPayCashOnDelivery(international, "MAD")).toBe(false);
  });
});

describe("computeTotals", () => {
  const tee = productBySlug.get("cropped-knit-tee")!.basePrice; // 690 MAD
  const sweater = productBySlug.get("chunky-rib-sweater")!.basePrice; // 1 290 MAD

  it("charges shipping below the threshold and reports what's left", () => {
    const totals = computeTotals({
      lines: [{ unitPriceMad: tee, quantity: 1 }],
      currency: "MAD",
      rates,
      zone: morocco,
    });
    expect(totals).toMatchObject({
      subtotal: 69_000,
      shipping: 3_500,
      total: 72_500,
      totalBase: 72_500,
      freeShippingRemainingBase: 31_000,
    });
  });

  it("converts each unit price, then sums (what the shopper sees adds up)", () => {
    const totals = computeTotals({
      lines: [{ unitPriceMad: sweater, quantity: 2 }],
      currency: "EUR",
      rates,
      zone: international,
    });
    // 1 290 MAD → 119 EUR each; shipping 150 MAD → 14 EUR
    expect(totals.unitPrices).toEqual([11_900]);
    expect(totals).toMatchObject({ subtotal: 23_800, shipping: 1_400, total: 25_200 });
    expect(totals.totalBase).toBe(258_000 + 15_000);
    expect(totals.fxRate).toBe(0.0925);
  });

  it("decides free shipping on the MAD subtotal", () => {
    const totals = computeTotals({
      lines: [{ unitPriceMad: 349_000, quantity: 1 }],
      currency: "USD",
      rates,
      zone: morocco,
    });
    expect(totals.shipping).toBe(0);
    expect(totals.freeShippingRemainingBase).toBe(0);
  });

  it("handles an empty cart", () => {
    const totals = computeTotals({ lines: [], currency: "EUR", rates, zone: morocco });
    expect(totals).toMatchObject({ subtotal: 0, shipping: 0, total: 0 });
  });
});

describe("formatMoney", () => {
  it("drops decimals on whole amounts", () => {
    expect(plain(formatMoney(32_300, "EUR", "en"))).toBe("€323");
    expect(plain(formatMoney(32_300, "EUR", "fr"))).toBe("323 €");
    expect(plain(formatMoney(35_100, "USD", "en"))).toBe("$351");
  });

  it("keeps cents when present", () => {
    expect(plain(formatMoney(325, "EUR", "en"))).toBe("€3.25");
  });

  it("shows dirhams with the currency code and Latin digits in Arabic", () => {
    expect(plain(formatMoney(349_000, "MAD", "en"))).toBe("MAD 3,490");
    expect(formatMoney(349_000, "MAD", "ar")).toMatch(/3.?490/);
  });
});
