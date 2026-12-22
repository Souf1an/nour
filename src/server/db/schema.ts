/**
 * Database schema (Postgres, through Drizzle).
 *
 * Every row belongs to a `stores` row. There is one permanent "live" store, and one
 * short-lived "sandbox" per visitor who uses the demo accounts: a sandbox is a private,
 * pre-filled copy, so the public demo admin never sees or changes live data.
 *
 * The catalogue itself (names, copy, prices) is typed data in `src/data`; the database
 * holds what changes at runtime.
 */
import { sql } from "drizzle-orm";
import {
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import type {
  Address,
  Currency,
  Locale,
  Localized,
  OrderStatus,
  PaymentMethod,
  ReviewStatus,
  Role,
} from "@/domain/types";

/** ISO strings in and out, as in the domain model (see `iso` in the API). */
const at = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const stores = pgTable(
  "stores",
  {
    id: text("id").primaryKey(),
    kind: text("kind").$type<"live" | "sandbox">().notNull(),
    nextOrderNumber: integer("next_order_number").notNull(),
    createdAt: at("created_at").notNull(),
    /** Sandboxes are deleted after this; null = permanent. */
    expiresAt: at("expires_at"),
  },
  (t) => [
    index("stores_expires_idx").on(t.expiresAt),
    check("stores_kind_check", sql`${t.kind} in ('live', 'sandbox')`),
  ],
);

const storeId = () =>
  text("store_id")
    .notNull()
    .references(() => stores.id, { onDelete: "cascade" });

// ── Accounts ───────────────────────────────────────────────────────────────

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    storeId: storeId(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    role: text("role").$type<Role>().notNull(),
    locale: text("locale").$type<Locale>().notNull(),
    /** Null = can't sign in with a password (demo personas). */
    passwordHash: text("password_hash"),
    defaultAddressId: text("default_address_id"),
    createdAt: at("created_at").notNull(),
  },
  (t) => [
    unique("users_store_email_key").on(t.storeId, t.email),
    check("users_role_check", sql`${t.role} in ('customer', 'admin')`),
  ],
);

export const addresses = pgTable(
  "addresses",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label"),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    line1: text("line1").notNull(),
    line2: text("line2"),
    city: text("city").notNull(),
    region: text("region"),
    postalCode: text("postal_code"),
    country: text("country").notNull(),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("addresses_user_idx").on(t.userId)],
);

/** Signed-in sessions. The id is the SHA-256 of the cookie token, never the token. */
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: at("expires_at").notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)],
);

/** Signed-out visitors with a bag or an order. The id is a hashed cookie token too. */
export const guests = pgTable("guests", {
  id: text("id").primaryKey(),
  createdAt: at("created_at").notNull(),
});

// ── Bag & wishlist ─────────────────────────────────────────────────────────

export const carts = pgTable(
  "carts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    guestId: text("guest_id")
      .unique()
      .references(() => guests.id, { onDelete: "cascade" }),
  },
  (t) => [check("carts_owner_check", sql`num_nonnulls(${t.userId}, ${t.guestId}) = 1`)],
);

export const cartLines = pgTable(
  "cart_lines",
  {
    cartId: text("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: text("variant_id").notNull(),
    quantity: integer("quantity").notNull(),
    /** Insertion order. */
    position: integer("position").generatedAlwaysAsIdentity(),
  },
  (t) => [
    primaryKey({ columns: [t.cartId, t.variantId] }),
    check("cart_lines_quantity_check", sql`${t.quantity} between 1 and 10`),
  ],
);

export const wishlistItems = pgTable(
  "wishlist_items",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productSlug: text("product_slug").notNull(),
    position: integer("position").generatedAlwaysAsIdentity(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.productSlug] })],
);

// ── Orders ─────────────────────────────────────────────────────────────────

export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey(),
    storeId: storeId(),
    number: text("number").notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    guestId: text("guest_id").references(() => guests.id, { onDelete: "set null" }),
    email: text("email").notNull(),
    status: text("status").$type<OrderStatus>().notNull(),
    paymentMethod: text("payment_method").$type<PaymentMethod>().notNull(),
    card: jsonb("card").$type<{ brand: string; last4: string }>(),
    locale: text("locale").$type<Locale>().notNull(),
    currency: text("currency").$type<Currency>().notNull(),
    fxRate: doublePrecision("fx_rate").notNull(),
    subtotal: integer("subtotal").notNull(),
    shipping: integer("shipping").notNull(),
    total: integer("total").notNull(),
    totalBase: integer("total_base").notNull(),
    shippingZone: text("shipping_zone").notNull(),
    /** Snapshot: later address edits don't rewrite past orders. */
    address: jsonb("address").$type<Omit<Address, "id" | "label">>().notNull(),
    createdAt: at("created_at").notNull(),
  },
  (t) => [
    unique("orders_store_number_key").on(t.storeId, t.number),
    index("orders_store_created_idx").on(t.storeId, t.createdAt),
    index("orders_user_idx").on(t.userId),
    index("orders_guest_idx").on(t.guestId),
    check(
      "orders_status_check",
      sql`${t.status} in ('pending', 'paid', 'shipped', 'delivered', 'cancelled')`,
    ),
  ],
);

const orderId = () =>
  text("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" });

export const orderLines = pgTable(
  "order_lines",
  {
    orderId: orderId(),
    position: integer("position").notNull(),
    productSlug: text("product_slug").notNull(),
    variantId: text("variant_id").notNull(),
    sku: text("sku").notNull(),
    name: jsonb("name").$type<Localized>().notNull(),
    colorName: jsonb("color_name").$type<Localized>().notNull(),
    size: text("size").notNull(),
    image: text("image").notNull(),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.orderId, t.position] }),
    check("order_lines_quantity_check", sql`${t.quantity} > 0`),
  ],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    orderId: orderId(),
    status: text("status").$type<OrderStatus>().notNull(),
    at: at("at").notNull(),
    note: text("note"),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

// ── Reviews, stock, rates ──────────────────────────────────────────────────

export const reviews = pgTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    storeId: storeId(),
    productSlug: text("product_slug").notNull(),
    /** Null for the sample reviews of the live store, or once the account is gone. */
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    rating: integer("rating").notNull(),
    title: text("title"),
    body: text("body").notNull(),
    locale: text("locale").$type<Locale>().notNull(),
    status: text("status").$type<ReviewStatus>().notNull(),
    createdAt: at("created_at").notNull(),
  },
  (t) => [
    unique("reviews_user_product_key").on(t.userId, t.productSlug),
    index("reviews_store_product_idx").on(t.storeId, t.productSlug),
    check("reviews_rating_check", sql`${t.rating} between 1 and 5`),
    check("reviews_status_check", sql`${t.status} in ('pending', 'approved', 'rejected')`),
  ],
);

export const stock = pgTable(
  "stock",
  {
    storeId: storeId(),
    variantId: text("variant_id").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.storeId, t.variantId] }),
    // The last line of defence against overselling.
    check("stock_quantity_check", sql`${t.quantity} >= 0`),
  ],
);

export const exchangeRates = pgTable(
  "exchange_rates",
  {
    storeId: storeId(),
    currency: text("currency").$type<Currency>().notNull(),
    rate: doublePrecision("rate").notNull(),
    rounding: integer("rounding").notNull(),
    updatedAt: at("updated_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.storeId, t.currency] })],
);

// ── Abuse protection ───────────────────────────────────────────────────────

/** Fixed-window counters for sensitive actions; keys are hashed. */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    expiresAt: at("expires_at").notNull(),
  },
  (t) => [index("rate_limits_expires_idx").on(t.expiresAt)],
);
