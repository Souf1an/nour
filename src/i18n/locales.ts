/**
 * Single source of truth for supported locales and their presentation rules.
 * Kept free of next-intl imports so it can be used anywhere (server, client, scripts).
 */
export const locales = ["en", "fr", "ar"] as const;
export type Locale = (typeof locales)[number];

/** Used when the browser's Accept-Language matches none of our locales. */
export const defaultLocale: Locale = "en";

export const localeConfig: Record<
  Locale,
  { label: string; dir: "ltr" | "rtl"; intl: string; ogLocale: string }
> = {
  en: { label: "English", dir: "ltr", intl: "en-GB", ogLocale: "en_GB" },
  fr: { label: "Français", dir: "ltr", intl: "fr-FR", ogLocale: "fr_FR" },
  // Moroccan e-commerce uses Latin digits, so we force the `latn` numbering system.
  ar: { label: "العربية", dir: "rtl", intl: "ar-MA-u-nu-latn", ogLocale: "ar_MA" },
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
