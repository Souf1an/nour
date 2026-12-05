import { z } from "zod";
import { currencies } from "@/lib/currency";

/**
 * Exchange-rate overrides, mirrored into a cookie when the admin edits them. User data
 * lives in the browser, but catalogue prices are rendered on the server: the cookie is
 * how the server learns this browser's rates, so every price on the page agrees.
 */
export const RATES_COOKIE = "NOUR_RATES";

export const ratesCookieSchema = z
  .array(
    z.object({
      currency: z.enum(currencies),
      rate: z.number().positive().max(1000),
      rounding: z.int().positive().max(10_000),
    }),
  )
  .max(currencies.length);
