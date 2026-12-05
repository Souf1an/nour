/**
 * Currency primitives shared by server and client.
 * Prices are stored once, in MAD minor units (centimes). Conversion to EUR/USD
 * uses rates from the `exchange_rates` table (Phase 2/3).
 */
export const currencies = ["MAD", "EUR", "USD"] as const;
export type Currency = (typeof currencies)[number];

export const BASE_CURRENCY: Currency = "MAD";
export const CURRENCY_COOKIE = "NOUR_CURRENCY";

export function isCurrency(value: unknown): value is Currency {
  return typeof value === "string" && (currencies as readonly string[]).includes(value);
}

/** Best guess for first-time visitors, from the visitor's country (Vercel geo header). */
export function currencyForCountry(country: string | null | undefined): Currency {
  if (!country) return BASE_CURRENCY;
  if (country === "MA") return "MAD";
  if (country === "US") return "USD";
  return "EUR";
}
