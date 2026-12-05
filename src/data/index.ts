/**
 * The catalogue as the rest of the app sees it: normalised, typed and validated once at
 * module load. Pure data, safe on the server (static rendering, SEO) and in the browser
 * (the mock API layers live stock and admin edits on top of it).
 */
import { editorialImages } from "@/content/editorial-images";
import type {
  Category,
  Color,
  ExchangeRate,
  Product,
  ProductImage,
  ShippingZone,
  Size,
  Variant,
} from "@/domain/types";
import { seededRandom } from "@/lib/random";
import * as source from "./catalog";

const PRODUCT_IMAGE = { width: 1200, height: 1500 } as const; // 4:5
/** Catalogue dates are fixed so server and client render identical "newest" order. */
const CATALOGUE_DATE = Date.UTC(2026, 10, 28, 9);
const DAY = 86_400_000;

const centimes = (mad: number) => Math.round(mad * 100);

/** Unsplash CDN URL cropped to 4:5; next/image resizes from this. */
export const unsplashProductUrl = (id: string) =>
  `https://images.unsplash.com/${id}?w=${PRODUCT_IMAGE.width}&h=${PRODUCT_IMAGE.height}&fit=crop&q=80&auto=format`;

/** "belted-wool-wrap-coat" → "BWWC" */
const abbreviate = (slug: string) =>
  slug
    .split("-")
    .map((word) => word[0])
    .join("")
    .toUpperCase();

const skuPart = (code: string) => code.replace(/-/g, "").slice(0, 3).toUpperCase();

/** Mostly healthy stock, with a few sold-out and low-stock variants. */
function stockLevel(random: () => number): number {
  const x = random();
  if (x < 0.06) return 0;
  if (x < 0.18) return 1 + Math.floor(random() * 3);
  return 4 + Math.floor(random() * 11);
}

// ── Reference data ─────────────────────────────────────────────────────────

export const colors: Color[] = source.colors.map((c, position) => ({ ...c, position }));
const colorByCode = new Map(colors.map((c) => [c.code, c]));

export const sizes: Size[] = source.sizes.map((code, position) => ({ code, position }));

export const categories: Category[] = source.categories.map((c, i) => {
  const image = editorialImages[c.slug as keyof typeof editorialImages];
  if (!image) throw new Error(`Category ${c.slug} has no editorial image`);
  return { ...c, position: i + 1, image: image.src };
});

export const defaultExchangeRates: ExchangeRate[] = source.exchangeRates.map((r) => ({
  currency: r.currency,
  rate: r.rate,
  rounding: r.rounding,
  updatedAt: new Date(CATALOGUE_DATE).toISOString(),
}));

export const shippingZones: ShippingZone[] = source.shippingZones.map((z) => ({
  code: z.code,
  name: z.name,
  countries: z.countries,
  rate: centimes(z.rateMad),
  freeOver: centimes(z.freeOverMad),
  codEnabled: z.cod_enabled,
}));

// ── Products ───────────────────────────────────────────────────────────────

function buildProduct(p: source.SeedProduct, index: number): Product {
  const random = seededRandom(p.slug);
  const abbr = abbreviate(p.slug);

  const variants: Variant[] = p.colors.flatMap((color) =>
    p.sizes.map((size) => {
      const sku = `NR-${abbr}-${skuPart(color)}-${size}`;
      return {
        id: sku,
        sku,
        productSlug: p.slug,
        color,
        size,
        stock: p.stock?.[`${color}/${size}`] ?? stockLevel(random),
        priceOverride: null,
      };
    }),
  );

  const images: ProductImage[] = p.images.map((image) => {
    const color = colorByCode.get(image.color ?? p.colors[0] ?? "")!.name;
    return {
      id: image.unsplash,
      src: unsplashProductUrl(image.unsplash),
      color: image.color ?? null,
      alt: {
        en: `${p.name.en} in ${color.en.toLowerCase()}`,
        fr: `${p.name.fr}, coloris ${color.fr.toLowerCase()}`,
        ar: `${p.name.ar} باللون ${color.ar}`,
      },
      ...PRODUCT_IMAGE,
      credit: { name: image.photographer, url: image.page },
    };
  });

  return {
    slug: p.slug,
    category: p.category,
    basePrice: centimes(p.priceMad),
    compareAtPrice: p.compareAtMad ? centimes(p.compareAtMad) : null,
    status: "active",
    featured: p.featured ?? false,
    // Staggered so "newest" has a stable, meaningful order (first in the file = newest).
    createdAt: new Date(CATALOGUE_DATE - index * 3 * DAY).toISOString(),
    name: p.name,
    description: p.description,
    details: p.details,
    colors: p.colors,
    sizes: p.sizes,
    images,
    variants,
  };
}

export const products: Product[] = source.products.map(buildProduct);

// ── Indexes & integrity ────────────────────────────────────────────────────

export const productBySlug = new Map(products.map((p) => [p.slug, p]));
export const variantById = new Map(products.flatMap((p) => p.variants.map((v) => [v.id, v])));
export const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));
export { colorByCode };

/** Fail fast (at build time) on catalogue mistakes a database would reject. */
function assertIntegrity() {
  const sizeCodes = new Set(sizes.map((s) => s.code));
  const seenSkus = new Set<string>();
  if (productBySlug.size !== products.length) throw new Error("Duplicate product slug");
  for (const p of products) {
    if (!categoryBySlug.has(p.category)) throw new Error(`${p.slug}: unknown category`);
    if (p.compareAtPrice !== null && p.compareAtPrice <= p.basePrice) {
      throw new Error(`${p.slug}: compare-at price must exceed the price`);
    }
    for (const v of p.variants) {
      if (seenSkus.has(v.sku)) throw new Error(`Duplicate SKU ${v.sku}`);
      seenSkus.add(v.sku);
      if (!colorByCode.has(v.color)) throw new Error(`${v.sku}: unknown colour`);
      if (!sizeCodes.has(v.size)) throw new Error(`${v.sku}: unknown size`);
    }
    for (const image of p.images) {
      if (image.color && !p.colors.includes(image.color)) {
        throw new Error(`${p.slug}: image colour ${image.color} not offered`);
      }
    }
  }
}
assertIntegrity();
