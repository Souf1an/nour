import "server-only";
import { cookies, headers } from "next/headers";
import { CURRENCY_COOKIE, currencyForCountry, isCurrency, type Currency } from "@/lib/currency";

/**
 * Reads the shopper's currency: explicit choice (cookie) first, then a geo guess.
 * This reads request data, so any component calling it must render inside <Suspense>
 * (Cache Components streams it in after the static shell).
 */
export async function getCurrency(): Promise<Currency> {
  const cookieValue = (await cookies()).get(CURRENCY_COOKIE)?.value;
  if (isCurrency(cookieValue)) return cookieValue;
  return currencyForCountry((await headers()).get("x-vercel-ip-country"));
}
