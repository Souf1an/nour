import type { MetadataRoute } from "next";
import { helpTopics } from "@/content/pages";
import { categories, products } from "@/data";
import { locales } from "@/i18n/locales";
import { siteUrl } from "@/lib/env";

/**
 * Every public page in every locale, each listing its translations (hreflang).
 * Personal pages (cart, account, orders, admin) are noindex and left out. No dates
 * from the clock, so the sitemap prerenders at build time.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number; lastModified?: string }[] = [
    { path: "", priority: 1 },
    { path: "/shop", priority: 0.9 },
    ...categories.map((c) => ({ path: `/c/${c.slug}`, priority: 0.8 })),
    ...products
      .filter((p) => p.status === "active")
      .map((p) => ({ path: `/p/${p.slug}`, priority: 0.7, lastModified: p.createdAt })),
    { path: "/about", priority: 0.4 },
    { path: "/privacy", priority: 0.2 },
    ...helpTopics.map((topic) => ({ path: `/help/${topic}`, priority: 0.3 })),
  ];

  const url = (locale: string, path: string) => `${siteUrl}/${locale}${path}`;
  return pages.flatMap(({ path, priority, lastModified }) =>
    locales.map((locale) => ({
      url: url(locale, path),
      lastModified,
      priority,
      alternates: {
        languages: {
          ...Object.fromEntries(locales.map((l) => [l, url(l, path)])),
          "x-default": url("en", path),
        },
      },
    })),
  );
}
