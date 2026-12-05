/**
 * Catalogue listing logic: URL ⇄ query, search, filters, sort and facet counts.
 *
 * The URL is the state (shareable, back-button friendly, crawlable). Parsing is
 * tolerant: unknown or malformed values are dropped rather than erroring, so an old or
 * hand-edited link still shows something sensible.
 */
import type { Category, Color, Product } from "@/domain/types";

export const sortOptions = ["featured", "newest", "price-asc", "price-desc"] as const;
export type SortOption = (typeof sortOptions)[number];

/** Price bands in MAD centimes; labels are formatted in the shopper's currency. */
export const priceBands = [
  { id: "under-800", min: 0, max: 80_000 },
  { id: "800-1500", min: 80_000, max: 150_000 },
  { id: "1500-3000", min: 150_000, max: 300_000 },
  { id: "over-3000", min: 300_000, max: null },
] as const;
export type PriceBandId = (typeof priceBands)[number]["id"];

export type CatalogQuery = {
  q: string;
  colors: string[];
  sizes: string[];
  price: PriceBandId | null;
  inStock: boolean;
  sort: SortOption;
};

export const emptyQuery: CatalogQuery = {
  q: "",
  colors: [],
  sizes: [],
  price: null,
  inStock: false,
  sort: "featured",
};

type RawParams = Record<string, string | string[] | undefined>;

const list = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value : [value ?? ""])
    .flatMap((v) => v.split(","))
    .map((v) => v.trim())
    .filter(Boolean);

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? "";

export function parseCatalogQuery(
  params: RawParams,
  known: { colors: readonly string[]; sizes: readonly string[] },
): CatalogQuery {
  const sort = first(params.sort);
  const price = first(params.price);
  return {
    q: first(params.q).slice(0, 80),
    colors: [...new Set(list(params.color))].filter((c) => known.colors.includes(c)),
    sizes: [...new Set(list(params.size))].filter((s) => known.sizes.includes(s)),
    price: priceBands.some((b) => b.id === price) ? (price as PriceBandId) : null,
    inStock: first(params.stock) === "1",
    sort: (sortOptions as readonly string[]).includes(sort) ? (sort as SortOption) : "featured",
  };
}

/** Serialise back to a query string, omitting defaults so URLs stay short. */
export function toSearchParams(query: CatalogQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.colors.length) params.set("color", query.colors.join(","));
  if (query.sizes.length) params.set("size", query.sizes.join(","));
  if (query.price) params.set("price", query.price);
  if (query.inStock) params.set("stock", "1");
  if (query.sort !== "featured") params.set("sort", query.sort);
  return params;
}

export const activeFilterCount = (query: CatalogQuery) =>
  query.colors.length + query.sizes.length + (query.price ? 1 : 0) + (query.inStock ? 1 : 0);

// ── Search ─────────────────────────────────────────────────────────────────

/**
 * Accent- and case-insensitive text for matching: "Écru" ≈ "ecru", and Arabic
 * diacritics, alef variants and tā' marbūṭa are folded ("كنزة" ≈ "كنزه").
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

type SearchContext = {
  categoryBySlug: ReadonlyMap<string, Category>;
  colorByCode: ReadonlyMap<string, Color>;
};

/** Searchable text in every language: shoppers may type "chemise" on the English site. */
function haystack(product: Product, ctx: SearchContext): string {
  const category = ctx.categoryBySlug.get(product.category);
  const colorNames = product.colors.flatMap((c) =>
    Object.values(ctx.colorByCode.get(c)?.name ?? {}),
  );
  return normalizeText(
    [
      ...Object.values(product.name),
      ...Object.values(product.description),
      ...Object.values(category?.name ?? {}),
      ...colorNames,
    ].join(" "),
  );
}

/** Every word of the query must appear (as a word prefix) in the product's text. */
export function matchesSearch(product: Product, q: string, ctx: SearchContext): boolean {
  const terms = normalizeText(q).split(" ").filter(Boolean);
  if (terms.length === 0) return true;
  const words = ` ${haystack(product, ctx)}`;
  return terms.every((term) => words.includes(` ${term}`));
}

// ── Filtering, sorting, facets ─────────────────────────────────────────────

const inBand = (price: number, id: PriceBandId) => {
  const band = priceBands.find((b) => b.id === id)!;
  return price >= band.min && (band.max === null || price < band.max);
};

const isAvailable = (product: Product) => product.variants.some((v) => v.stock > 0);

/** Products in scope before facet filters: active, in the category, matching the search. */
export function scopeProducts(
  products: readonly Product[],
  scope: { category?: string; q: string },
  ctx: SearchContext,
): Product[] {
  return products.filter(
    (p) =>
      p.status === "active" &&
      (!scope.category || p.category === scope.category) &&
      matchesSearch(p, scope.q, ctx),
  );
}

export function applyFilters(products: readonly Product[], query: CatalogQuery): Product[] {
  return products.filter(
    (p) =>
      (query.colors.length === 0 || p.colors.some((c) => query.colors.includes(c))) &&
      // A size filter means "available in that size", not merely "made in it".
      (query.sizes.length === 0 ||
        p.variants.some((v) => query.sizes.includes(v.size) && v.stock > 0)) &&
      (!query.price || inBand(p.basePrice, query.price)) &&
      (!query.inStock || isAvailable(p)),
  );
}

export function sortProducts(products: readonly Product[], sort: SortOption): Product[] {
  const newest = (a: Product, b: Product) => b.createdAt.localeCompare(a.createdAt);
  const sorted = [...products];
  switch (sort) {
    case "newest":
      return sorted.sort(newest);
    case "price-asc":
      return sorted.sort((a, b) => a.basePrice - b.basePrice || newest(a, b));
    case "price-desc":
      return sorted.sort((a, b) => b.basePrice - a.basePrice || newest(a, b));
    case "featured":
      // Featured first, sold-out last, then newest.
      return sorted.sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) ||
          Number(isAvailable(b)) - Number(isAvailable(a)) ||
          newest(a, b),
      );
  }
}

export type Facets = {
  colors: { code: string; count: number }[];
  sizes: { code: string; count: number }[];
  prices: { id: PriceBandId; count: number }[];
  inStock: number;
};

/** Options worth offering for the products in scope, with counts. */
export function computeFacets(
  products: readonly Product[],
  order: { colors: readonly string[]; sizes: readonly string[] },
): Facets {
  const count = (predicate: (p: Product) => boolean) => products.filter(predicate).length;
  return {
    colors: order.colors
      .map((code) => ({ code, count: count((p) => p.colors.includes(code)) }))
      .filter((f) => f.count > 0),
    sizes: order.sizes
      .map((code) => ({
        code,
        count: count((p) => p.variants.some((v) => v.size === code && v.stock > 0)),
      }))
      .filter((f) => f.count > 0),
    prices: priceBands
      .map((b) => ({ id: b.id, count: count((p) => inBand(p.basePrice, b.id)) }))
      .filter((f) => f.count > 0),
    inStock: count(isAvailable),
  };
}
