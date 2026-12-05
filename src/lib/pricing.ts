/**
 * Pricing: conversion, rounding, shipping and order totals. Pure functions, shared by
 * the catalogue pages, the cart and checkout, so every screen agrees to the centime.
 *
 * Rules
 * - Catalogue prices are MAD centimes. EUR/USD prices are converted per unit, then
 *   rounded to the currency's `rounding` step (100 = whole euros/dollars), the way a
 *   shop shows "€323" rather than "€322.83".
 * - Free shipping is decided on the MAD subtotal, so the threshold is the same for
 *   everyone whatever their currency.
 * - Totals are always recomputed from catalogue prices; a cart only carries variant ids
 *   and quantities (never trust client prices).
 */
import { localeConfig, type Locale } from "@/i18n/locales";
import type { Currency, ExchangeRate, Minor, Product, ShippingZone, Variant } from "@/domain/types";
import { BASE_CURRENCY } from "./currency";

export function rateFor(rates: readonly ExchangeRate[], currency: Currency): ExchangeRate {
  const rate = rates.find((r) => r.currency === currency);
  if (!rate) throw new Error(`No exchange rate for ${currency}`);
  return rate;
}

/** Convert MAD centimes to `currency` minor units, rounded to the currency's step. */
export function convert(
  amountMad: Minor,
  currency: Currency,
  rates: readonly ExchangeRate[],
): Minor {
  if (currency === BASE_CURRENCY) return amountMad;
  const { rate, rounding } = rateFor(rates, currency);
  return Math.round((amountMad * rate) / rounding) * rounding;
}

/** A variant's price in MAD centimes. */
export const unitPriceMad = (product: Product, variant?: Variant): Minor =>
  variant?.priceOverride ?? product.basePrice;

// ── Formatting ─────────────────────────────────────────────────────────────

const formatters = new Map<string, Intl.NumberFormat>();

/** "1 290 MAD", "€323", "323,50 €"… whole amounts drop the decimals. */
export function formatMoney(amount: Minor, currency: Currency, locale: Locale): string {
  const whole = amount % 100 === 0;
  const key = `${locale}:${currency}:${whole}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(localeConfig[locale].intl, {
      style: "currency",
      currency,
      currencyDisplay: currency === "MAD" ? "code" : "narrowSymbol",
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    });
    formatters.set(key, formatter);
  }
  return formatter.format(amount / 100);
}

// ── Shipping ───────────────────────────────────────────────────────────────

/** The zone listing the country, else the fallback zone (empty country list). */
export function zoneForCountry(zones: readonly ShippingZone[], country: string): ShippingZone {
  const zone =
    zones.find((z) => z.countries.includes(country.toUpperCase())) ??
    zones.find((z) => z.countries.length === 0);
  if (!zone) throw new Error(`No shipping zone for ${country}`);
  return zone;
}

/** Shipping in MAD centimes for a MAD subtotal. */
export const shippingCostMad = (zone: ShippingZone, subtotalMad: Minor): Minor =>
  subtotalMad === 0 || (zone.freeOver !== null && subtotalMad >= zone.freeOver) ? 0 : zone.rate;

/** Cash on delivery: zones that allow it, paid in dirhams only. */
export const canPayCashOnDelivery = (zone: ShippingZone, currency: Currency) =>
  zone.codEnabled && currency === "MAD";

// ── Totals ─────────────────────────────────────────────────────────────────

export type PricedLine = { unitPriceMad: Minor; quantity: number };

export type Totals = {
  currency: Currency;
  fxRate: number;
  /** Per-line unit prices in the presentment currency (same order as the input). */
  unitPrices: Minor[];
  subtotal: Minor;
  shipping: Minor;
  total: Minor;
  subtotalBase: Minor;
  shippingBase: Minor;
  totalBase: Minor;
  /** MAD centimes still needed for free shipping (0 when already free). */
  freeShippingRemainingBase: Minor;
};

export function computeTotals(input: {
  lines: readonly PricedLine[];
  currency: Currency;
  rates: readonly ExchangeRate[];
  zone: ShippingZone;
}): Totals {
  const { lines, currency, rates, zone } = input;
  const unitPrices = lines.map((l) => convert(l.unitPriceMad, currency, rates));
  const subtotal = lines.reduce((sum, l, i) => sum + unitPrices[i]! * l.quantity, 0);
  const subtotalBase = lines.reduce((sum, l) => sum + l.unitPriceMad * l.quantity, 0);
  const shippingBase = shippingCostMad(zone, subtotalBase);
  const shipping = convert(shippingBase, currency, rates);

  return {
    currency,
    fxRate: currency === BASE_CURRENCY ? 1 : rateFor(rates, currency).rate,
    unitPrices,
    subtotal,
    shipping,
    total: subtotal + shipping,
    subtotalBase,
    shippingBase,
    totalBase: subtotalBase + shippingBase,
    freeShippingRemainingBase:
      zone.freeOver === null || subtotalBase === 0 ? 0 : Math.max(0, zone.freeOver - subtotalBase),
  };
}
