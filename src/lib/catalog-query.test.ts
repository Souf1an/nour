import { describe, expect, it } from "vitest";
import { categoryBySlug, colorByCode, colors, products, sizes } from "@/data";
import {
  applyFilters,
  computeFacets,
  emptyQuery,
  matchesSearch,
  normalizeText,
  parseCatalogQuery,
  scopeProducts,
  sortProducts,
  toSearchParams,
} from "./catalog-query";

const known = { colors: colors.map((c) => c.code), sizes: sizes.map((s) => s.code) };
const ctx = { categoryBySlug, colorByCode };
const slugs = (list: { slug: string }[]) => list.map((p) => p.slug);
const search = (q: string) => slugs(scopeProducts(products, { q }, ctx));

describe("parseCatalogQuery", () => {
  it("parses lists, repeated keys and flags", () => {
    expect(
      parseCatalogQuery(
        {
          color: ["sand,sage", "sand"],
          size: "M",
          price: "800-1500",
          stock: "1",
          sort: "newest",
          q: "  linen ",
        },
        known,
      ),
    ).toEqual({
      q: "linen",
      colors: ["sand", "sage"],
      sizes: ["M"],
      price: "800-1500",
      inStock: true,
      sort: "newest",
    });
  });

  it("drops unknown values instead of failing", () => {
    expect(
      parseCatalogQuery({ color: "neon", size: "XXXL", price: "free", sort: "random" }, known),
    ).toEqual(emptyQuery);
  });

  it("round-trips through the URL, omitting defaults", () => {
    const query = { ...emptyQuery, colors: ["sand"], sort: "price-asc" as const };
    expect(toSearchParams(query).toString()).toBe("color=sand&sort=price-asc");
    expect(toSearchParams(emptyQuery).toString()).toBe("");
    expect(parseCatalogQuery(Object.fromEntries(toSearchParams(query)), known)).toEqual(query);
  });
});

describe("search", () => {
  it("folds accents and Arabic letter variants", () => {
    expect(normalizeText("Écru Crème")).toBe("ecru creme");
    expect(normalizeText("كنزةٌ")).toBe(normalizeText("كنزه"));
  });

  it("matches in every language and by colour or category", () => {
    expect(search("trench")).toEqual(["double-breasted-cotton-trench"]);
    expect(search("pantalon lin")).toContain("drawstring-linen-trousers");
    expect(search("حقيبة")).toEqual(["leather-shoulder-bag"]);
    expect(search("terracotta")).toEqual(["drawstring-linen-trousers"]);
    // Every knit (category name), plus the coat whose description says "over knitwear".
    const knits = products.filter((p) => p.category === "knitwear").map((p) => p.slug);
    expect(search("knitwear")).toEqual(expect.arrayContaining(knits));
    expect(search("knitwear")).toContain("belted-wool-wrap-coat");
  });

  it("requires every word, matched at word starts", () => {
    expect(search("linen coat")).toEqual([]);
    // "wool" must not match inside another word
    const product = products.find((p) => p.slug === "leather-belt")!;
    expect(matchesSearch(product, "ool", ctx)).toBe(false);
  });
});

describe("filters", () => {
  const query = (patch: Partial<typeof emptyQuery>) => ({ ...emptyQuery, ...patch });

  it("filters by colour, available size, price band and stock", () => {
    expect(slugs(applyFilters(products, query({ colors: ["terracotta"] })))).toEqual([
      "drawstring-linen-trousers",
    ]);
    expect(
      applyFilters(products, query({ sizes: ["ONE"] })).every((p) => p.category === "accessories"),
    ).toBe(true);
    expect(
      applyFilters(products, query({ price: "over-3000" })).every((p) => p.basePrice >= 300_000),
    ).toBe(true);
    const cocoon = products.find((p) => p.slug === "teddy-cocoon-coat")!;
    // The cream colourway is sold out, but caramel isn't: still "in stock".
    expect(applyFilters([cocoon], query({ inStock: true }))).toHaveLength(1);
  });

  it("sorts by price, newest and featured-first", () => {
    const byPrice = sortProducts(products, "price-asc").map((p) => p.basePrice);
    expect(byPrice).toEqual([...byPrice].sort((a, b) => a - b));
    expect(sortProducts(products, "newest")[0]!.slug).toBe(products[0]!.slug);
    const featured = sortProducts(products, "featured");
    const firstNonFeatured = featured.findIndex((p) => !p.featured);
    expect(featured.slice(firstNonFeatured).some((p) => p.featured)).toBe(false);
  });

  it("computes facets for the products in scope", () => {
    const accessories = scopeProducts(products, { category: "accessories", q: "" }, ctx);
    const facets = computeFacets(accessories, known);
    expect(facets.sizes).toEqual([{ code: "ONE", count: 4 }]);
    expect(facets.colors.map((c) => c.code).sort()).toEqual(["cream", "tan"]);
  });
});
