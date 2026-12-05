import "server-only";
import { getLocale } from "next-intl/server";
import { defaultExchangeRates } from "@/data";
import type { Minor } from "@/domain/types";
import { getCurrency } from "@/features/currency/get-currency";
import { convert, formatMoney } from "@/lib/pricing";

/**
 * Formats MAD prices in the shopper's currency. Reads the currency cookie, so anything
 * using it renders inside <Suspense> and streams after the static shell.
 */
export async function getPriceFormatter() {
  const [currency, locale] = await Promise.all([getCurrency(), getLocale()]);
  const rates = defaultExchangeRates;
  return {
    currency,
    format: (amountMad: Minor) =>
      formatMoney(convert(amountMad, currency, rates), currency, locale),
  };
}

export type PriceFormat = Awaited<ReturnType<typeof getPriceFormatter>>["format"];
