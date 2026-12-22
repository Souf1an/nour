/**
 * Domain model. Shaped like the relational schema a real backend would expose:
 * money is integer minor units, prices are stored once in the base currency (MAD),
 * and orders snapshot everything they need so later catalogue edits never rewrite
 * history.
 */
import type { Locale } from "@/i18n/locales";
import type { Currency } from "@/lib/currency";

export type { Currency, Locale };

/** Text in every supported language. */
export type Localized = Record<Locale, string>;

/** Integer amount in a currency's minor units (centimes / cents). */
export type Minor = number;

// ── Catalogue ──────────────────────────────────────────────────────────────

export type Category = {
  slug: string;
  position: number;
  image: string;
  name: Localized;
  description: Localized;
};

export type Color = { code: string; hex: string; name: Localized; position: number };

export type Size = { code: string; position: number };

export type ProductStatus = "draft" | "active" | "archived";

export type ProductImage = {
  id: string;
  src: string;
  /** Shown only when this colour is selected; null = every colour. */
  color: string | null;
  alt: Localized;
  width: number;
  height: number;
  credit: { name: string; url: string };
};

export type Variant = {
  /** The SKU doubles as the variant id. */
  id: string;
  sku: string;
  productSlug: string;
  color: string;
  size: string;
  /** Stock at catalogue build time; live stock is kept by the store. */
  stock: number;
  /** MAD centimes; null = product base price. */
  priceOverride: Minor | null;
};

export type Product = {
  slug: string;
  category: string;
  /** MAD centimes */
  basePrice: Minor;
  compareAtPrice: Minor | null;
  status: ProductStatus;
  featured: boolean;
  createdAt: string;
  name: Localized;
  description: Localized;
  details: Localized;
  colors: string[];
  sizes: string[];
  images: ProductImage[];
  variants: Variant[];
};

// ── Pricing & shipping ─────────────────────────────────────────────────────

export type ExchangeRate = {
  currency: Currency;
  /** Units of `currency` per 1 MAD. */
  rate: number;
  /** Round converted prices to this many minor units (100 = whole units). */
  rounding: number;
  updatedAt: string;
};

export type ShippingZone = {
  code: string;
  name: Localized;
  /** ISO 3166-1 alpha-2; empty = fallback zone (rest of the world). */
  countries: string[];
  /** MAD centimes */
  rate: Minor;
  /** MAD centimes; free shipping at or above this subtotal. */
  freeOver: Minor | null;
  codEnabled: boolean;
};

// ── Accounts ───────────────────────────────────────────────────────────────

export type Role = "customer" | "admin";

export type Address = {
  id: string;
  label?: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  region?: string;
  postalCode?: string;
  country: string;
};

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  locale: Locale;
  createdAt: string;
  addresses: Address[];
  defaultAddressId: string | null;
  /** Signed in to a demo sandbox: a private copy of the store that expires. */
  demo?: boolean;
};

// ── Cart & orders ──────────────────────────────────────────────────────────

export type CartLine = { variantId: string; quantity: number };

export type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";
export type PaymentMethod = "card" | "cod";

export type OrderLine = {
  productSlug: string;
  variantId: string;
  sku: string;
  name: Localized;
  colorName: Localized;
  size: string;
  image: string;
  /** Presentment currency minor units, as charged. */
  unitPrice: Minor;
  quantity: number;
};

export type OrderEvent = { status: OrderStatus; at: string; note?: string };

export type Order = {
  id: string;
  number: string;
  userId: string | null;
  email: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  card: { brand: string; last4: string } | null;
  locale: Locale;
  currency: Currency;
  fxRate: number;
  lines: OrderLine[];
  subtotal: Minor;
  shipping: Minor;
  total: Minor;
  /** MAD centimes, for reporting across currencies. */
  totalBase: Minor;
  shippingZone: string;
  address: Omit<Address, "id" | "label">;
  createdAt: string;
  events: OrderEvent[];
};

// ── Reviews ────────────────────────────────────────────────────────────────

export type ReviewStatus = "pending" | "approved" | "rejected";

export type Review = {
  id: string;
  productSlug: string;
  /** Null for sample reviews, or once the account is gone. */
  userId: string | null;
  authorName: string;
  rating: number;
  title?: string;
  body: string;
  /** Language the review was written in. */
  locale: Locale;
  status: ReviewStatus;
  createdAt: string;
};
