"use server";

import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { CURRENCY_COOKIE, currencies } from "@/lib/currency";
import { LIVE_RATES_TAG } from "@/server/rates";

const schema = z.enum(currencies);

/** Persists the currency choice for a year. Setting a cookie in a Server Action
 *  makes Next re-render the current route, so every price updates in place. */
export async function setCurrency(input: unknown) {
  const currency = schema.parse(input);
  (await cookies()).set(CURRENCY_COOKIE, currency, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

/**
 * Re-render server-rendered prices after the exchange rates they use changed: an admin edited
 * them, or the visitor entered or left a demo sandbox. Also drops prefetched pages.
 */
export async function refreshPrices() {
  updateTag(LIVE_RATES_TAG);
}
