import "server-only";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { defaultExchangeRates } from "@/data";
import type { ExchangeRate, Minor } from "@/domain/types";
import { getCurrency } from "@/features/currency/get-currency";
import { RATES_COOKIE, ratesCookieSchema } from "@/features/currency/rates-cookie";
import { convert, formatMoney } from "@/lib/pricing";

/** Default rates, with this browser's admin overrides (if any) on top. */
async function getRates(): Promise<ExchangeRate[]> {
  const raw = (await cookies()).get(RATES_COOKIE)?.value;
  if (!raw) return defaultExchangeRates;
  try {
    const overrides = ratesCookieSchema.parse(JSON.parse(raw));
    return defaultExchangeRates.map((rate) => {
      const override = overrides.find((o) => o.currency === rate.currency);
      return override ? { ...rate, ...override } : rate;
    });
  } catch {
    return defaultExchangeRates; // ignore a tampered or outdated cookie
  }
}

/**
 * Formats MAD prices in the shopper's currency. Reads cookies, so anything using it
 * renders inside <Suspense> and streams after the static shell.
 */
export async function getPriceFormatter() {
  const [currency, locale, rates] = await Promise.all([getCurrency(), getLocale(), getRates()]);
  return {
    currency,
    format: (amountMad: Minor) =>
      formatMoney(convert(amountMad, currency, rates), currency, locale),
  };
}

export type PriceFormat = Awaited<ReturnType<typeof getPriceFormatter>>["format"];
