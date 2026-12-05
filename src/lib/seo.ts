import type { Metadata } from "next";
import { locales, type Locale } from "@/i18n/locales";

/**
 * Canonical URL and hreflang alternates for a page that exists in every locale.
 * `path` is locale-free and starts with "/" (or is "" for the homepage).
 */
export function alternatesFor(locale: Locale, path: string): Metadata["alternates"] {
  return {
    canonical: `/${locale}${path}`,
    languages: {
      ...Object.fromEntries(locales.map((l) => [l, `/${l}${path}`])),
      "x-default": `/en${path}`,
    },
  };
}

/** Personal or transactional pages: keep them out of search results. */
export const privatePage: Metadata["robots"] = { index: false, follow: true };
