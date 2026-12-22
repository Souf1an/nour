import "server-only";
import { getLocale } from "next-intl/server";
import type { Minor } from "@/domain/types";
import { getCurrency } from "@/features/currency/get-currency";
import { convert, formatMoney } from "@/lib/pricing";
import { getRates } from "@/server/rates";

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
