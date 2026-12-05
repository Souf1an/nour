"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { CURRENCY_COOKIE, currencies } from "@/lib/currency";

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
