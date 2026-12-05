import { locales } from "@/i18n/locales";

/**
 * "/sign-in?next=…" pointing back at the current page. `next` is locale-less because the
 * localized router adds the prefix itself.
 */
export function signInPathHere(): string {
  const { pathname, search } = window.location;
  const prefix = new RegExp(`^/(${locales.join("|")})(?=/|$)`);
  const next = (pathname.replace(prefix, "") || "/") + search;
  return `/sign-in?next=${encodeURIComponent(next)}`;
}
