"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { CURRENCY_COOKIE, currencies } from "@/lib/currency";
import { RATES_COOKIE, ratesCookieSchema } from "./rates-cookie";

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

/** Mirror the admin's exchange rates into a cookie (see rates-cookie.ts); null clears it. */
export async function syncRates(input: unknown) {
  const jar = await cookies();
  if (input === null) {
    jar.delete(RATES_COOKIE);
    return;
  }
  const rates = ratesCookieSchema.parse(input);
  jar.set(RATES_COOKIE, JSON.stringify(rates), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}
