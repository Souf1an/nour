import { localeConfig, type Locale } from "@/i18n/locales";

/** Countries we ship to. Morocco is its own zone; everything else is "International". */
const SHIPPING_COUNTRIES = [
  "MA",
  "FR",
  "BE",
  "ES",
  "PT",
  "DE",
  "IT",
  "NL",
  "CH",
  "LU",
  "GB",
  "IE",
  "US",
  "CA",
  "AE",
  "SA",
  "QA",
  "TN",
  "SN",
  "CI",
] as const;

/** Country options with names in the shopper's language; Morocco first, the rest A–Z. */
export function countryOptions(locale: Locale) {
  const names = new Intl.DisplayNames([localeConfig[locale].intl], { type: "region" });
  const collator = new Intl.Collator(localeConfig[locale].intl);
  const options = SHIPPING_COUNTRIES.map((code) => ({ code, name: names.of(code) ?? code }));
  const [morocco, ...rest] = options;
  return [morocco!, ...rest.sort((a, b) => collator.compare(a.name, b.name))];
}

export function countryName(code: string, locale: Locale) {
  return new Intl.DisplayNames([localeConfig[locale].intl], { type: "region" }).of(code) ?? code;
}
