import { getLocale, getTranslations } from "next-intl/server";
import { Suspense, type ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { categories, categoryBySlug, colorByCode, colors, products, sizes } from "@/data";
import { Link } from "@/i18n/navigation";
import {
  applyFilters,
  computeFacets,
  parseCatalogQuery,
  priceBands,
  scopeProducts,
  sortProducts,
  toSearchParams,
} from "@/lib/catalog-query";
import { ListingControls, type FacetOptions } from "./listing-controls";
import { getPriceFormatter } from "./pricing";
import { ProductCard, ProductGrid, ProductGridSkeleton } from "./product-card";

const known = { colors: colors.map((c) => c.code), sizes: sizes.map((s) => s.code) };
const ctx = { categoryBySlug, colorByCode };

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Category tabs above a listing: All + each category, current one marked. */
export async function CategoryNav({ current }: { current?: string }) {
  const t = await getTranslations("catalog");
  const locale = await getLocale();
  const items = [
    { href: "/shop", label: t("all"), active: !current },
    ...categories.map((c) => ({
      href: `/c/${c.slug}`,
      label: c.name[locale],
      active: current === c.slug,
    })),
  ];
  return (
    <nav aria-label={t("categories")} className="-mx-4 [scrollbar-width:none] overflow-x-auto px-4">
      <ul className="flex gap-6 label-caps whitespace-nowrap">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className="inline-block link-underline py-2 text-muted-foreground aria-[current=page]:text-foreground"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Listing body: everything that depends on the URL query and the currency cookie, so it
 * streams in behind a skeleton while the page heading ships in the static shell.
 */
export function Listing(props: {
  searchParams: SearchParams;
  category?: string;
  basePath: string;
}) {
  return (
    <Suspense
      fallback={
        <div>
          <div className="h-16 border-y border-line" />
          <div className="mt-8 lg:mt-10">
            <ProductGridSkeleton />
          </div>
        </div>
      }
    >
      <ListingResults {...props} />
    </Suspense>
  );
}

async function ListingResults({
  searchParams,
  category,
  basePath,
}: {
  searchParams: SearchParams;
  category?: string;
  basePath: string;
}) {
  const query = parseCatalogQuery(await searchParams, known);
  const [{ format }, locale, t] = await Promise.all([
    getPriceFormatter(),
    getLocale(),
    getTranslations("catalog"),
  ]);

  const scoped = scopeProducts(products, { category, q: query.q }, ctx);
  const results = sortProducts(applyFilters(scoped, query), query.sort);
  const facets = computeFacets(scoped, known);

  const options: FacetOptions = {
    colors: facets.colors.map(({ code, count }) => {
      const color = colorByCode.get(code)!;
      return { value: code, label: color.name[locale], hex: color.hex, count };
    }),
    sizes: facets.sizes.map(({ code, count }) => ({ value: code, label: code, count })),
    prices: facets.prices.map(({ id, count }) => {
      const band = priceBands.find((b) => b.id === id)!;
      const label =
        band.min === 0
          ? t("priceUnder", { max: format(band.max!) })
          : band.max === null
            ? t("priceOver", { min: format(band.min) })
            : t("priceBetween", { min: format(band.min), max: format(band.max) });
      return { value: id, label, count };
    }),
    inStock: facets.inStock,
  };

  // "Clear filters" keeps the search term.
  const cleared = toSearchParams({ ...query, colors: [], sizes: [], price: null, inStock: false });
  const clearHref = cleared.size ? `${basePath}?${cleared}` : basePath;

  return (
    <ListingControls query={query} facets={options} total={results.length}>
      {results.length > 0 ? (
        <ProductGrid>
          {results.map((product, i) => (
            <li key={product.slug}>
              <ProductCard product={product} format={format} priority={i < 4} />
            </li>
          ))}
        </ProductGrid>
      ) : (
        <EmptyResults clearHref={clearHref} />
      )}
    </ListingControls>
  );
}

async function EmptyResults({ clearHref }: { clearHref: string }) {
  const t = await getTranslations("catalog");
  return (
    <div className="py-24 text-center">
      <p className="text-display text-4xl">{t("emptyTitle")}</p>
      <p className="mx-auto mt-4 max-w-sm text-sm text-muted-foreground">{t("emptyBody")}</p>
      <Link href={clearHref} className={buttonVariants({ size: "xl", className: "mt-8" })}>
        {t("emptyCta")}
      </Link>
    </div>
  );
}

/** Page heading shared by listings: eyebrow, oversized title, intro, category tabs. */
export function ListingHeader({
  title,
  intro,
  eyebrow,
  nav,
}: {
  title: ReactNode;
  intro?: ReactNode;
  eyebrow?: ReactNode;
  nav?: ReactNode;
}) {
  return (
    <header className="pt-10 pb-8 lg:pt-16 lg:pb-10">
      {eyebrow && <p className="label-caps text-muted-foreground">{eyebrow}</p>}
      <div className="mt-3 grid gap-6 lg:grid-cols-12 lg:items-end">
        <h1 className="text-display text-[clamp(3rem,7vw,6.5rem)] lg:col-span-7">{title}</h1>
        {intro && (
          <p className="max-w-md text-[0.9375rem] leading-relaxed text-muted-foreground lg:col-span-4 lg:col-start-9 lg:pb-3">
            {intro}
          </p>
        )}
      </div>
      {nav && <div className="mt-10">{nav}</div>}
    </header>
  );
}
