/**
 * Primary navigation. Category slugs match src/data/catalog.ts.
 */
export const primaryNav = [
  { key: "newIn", href: "/shop?sort=newest" },
  { key: "outerwear", href: "/c/outerwear" },
  { key: "knitwear", href: "/c/knitwear" },
  { key: "shirts", href: "/c/shirts" },
  { key: "trousers", href: "/c/trousers" },
  { key: "accessories", href: "/c/accessories" },
] as const;

export type NavKey = (typeof primaryNav)[number]["key"] | "shopAll";
