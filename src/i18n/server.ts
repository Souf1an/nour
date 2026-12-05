import "server-only";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { isLocale, type Locale } from "./locales";

/**
 * Every page/layout under [locale] starts with this: it narrows the route param to a
 * supported Locale (404 otherwise) and registers it with next-intl so rendering
 * doesn't need request headers — which keeps pages statically prerenderable.
 */
export async function initLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  return locale;
}
