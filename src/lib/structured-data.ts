import type { Category, Product } from "@/domain/types";
import type { Locale } from "@/i18n/locales";
import { siteUrl } from "@/lib/env";

const page = (locale: Locale, path: string) => `${siteUrl}/${locale}${path}`;

/** schema.org Product with one offer per variant price (prices in MAD, the base currency). */
export function productJsonLd(product: Product, category: Category, locale: Locale) {
  const prices = product.variants.map((v) => v.priceOverride ?? product.basePrice);
  const inStock = product.variants.some((v) => v.stock > 0);
  const low = Math.min(...prices) / 100;
  const high = Math.max(...prices) / 100;
  const availability = `https://schema.org/${inStock ? "InStock" : "OutOfStock"}`;
  return {
    "@type": "Product",
    name: product.name[locale],
    description: product.description[locale],
    image: product.images.map((img) => img.src),
    sku: product.slug,
    category: category.name[locale],
    brand: { "@type": "Brand", name: "NOUR" },
    offers:
      low === high
        ? {
            "@type": "Offer",
            url: page(locale, `/p/${product.slug}`),
            price: low,
            priceCurrency: "MAD",
            availability,
          }
        : {
            "@type": "AggregateOffer",
            url: page(locale, `/p/${product.slug}`),
            lowPrice: low,
            highPrice: high,
            priceCurrency: "MAD",
            offerCount: product.variants.length,
            availability,
          },
  };
}

export function breadcrumbJsonLd(locale: Locale, items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: page(locale, item.path),
    })),
  };
}

export function organizationJsonLd(locale: Locale, description: string) {
  return {
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "NOUR",
        url: page(locale, ""),
        logo: `${siteUrl}/icon.svg`,
        description,
      },
      {
        "@type": "WebSite",
        name: "NOUR",
        url: page(locale, ""),
        inLanguage: locale,
        publisher: { "@id": `${siteUrl}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${page(locale, "/search")}?q={query}`,
          "query-input": "required name=query",
        },
      },
    ],
  };
}
