import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag, io } from "next/cache";
import { cookies } from "next/headers";
import { defaultExchangeRates } from "@/data";
import type { ExchangeRate } from "@/domain/types";
import { findSessionUser, LIVE_STORE, SESSION_COOKIE } from "./context";
import { getDb } from "./db/client";
import { exchangeRates } from "./db/schema";

export const LIVE_RATES_TAG = "live-rates";

async function queryRates(storeId: string): Promise<ExchangeRate[]> {
  const rows = await getDb().select().from(exchangeRates).where(eq(exchangeRates.storeId, storeId));
  return rows.map(({ currency, rate, rounding, updatedAt }) => ({
    currency,
    rate,
    rounding,
    updatedAt: updatedAt.toISOString(),
  }));
}

/** Shared by every visitor until an admin changes a rate. */
async function liveRates() {
  "use cache";
  cacheTag(LIVE_RATES_TAG);
  cacheLife("days");
  return queryRates(LIVE_STORE);
}

/**
 * Exchange rates for the prices rendered on the server: the live store's, or the sandbox's
 * for a demo visitor. The catalogue stays readable if the database is down.
 */
export async function getRates(): Promise<ExchangeRate[]> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // Sessions are checked against the clock, which only a real request may read.
  if (token) await io();
  try {
    const user = token ? await findSessionUser(getDb(), token, new Date()) : null;
    const rates =
      user && user.storeId !== LIVE_STORE ? await queryRates(user.storeId) : await liveRates();
    return rates.length > 0 ? rates : defaultExchangeRates;
  } catch (error) {
    console.error("Falling back to the default exchange rates", error);
    return defaultExchangeRates;
  }
}
