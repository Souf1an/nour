import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./locales";

export const routing = defineRouting({
  locales,
  defaultLocale,
  // Always prefix (/en, /fr, /ar): unambiguous URLs, clean hreflang, cacheable pages.
  localePrefix: "always",
  // First visit: negotiate from Accept-Language. After the user picks a language,
  // next-intl stores it in the NEXT_LOCALE cookie and that choice wins.
  localeDetection: true,
  localeCookie: { name: "NEXT_LOCALE", maxAge: 60 * 60 * 24 * 365 },
});
