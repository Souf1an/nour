/**
 * In-browser implementation of the API contract.
 *
 * It behaves like a server would: every call is async with network-like latency, inputs
 * are validated with Zod, permissions are checked against the session, and money is
 * recomputed from the catalogue (a cart holds only variant ids and quantities).
 */
import { colorByCode, productBySlug, shippingZones, variantById } from "@/data";
import { canTransition, holdsStock } from "@/domain/order-status";
import type { CartLine, Order, User } from "@/domain/types";
import { canPayCashOnDelivery, computeTotals, unitPriceMad, zoneForCountry } from "@/lib/pricing";
import { chargeTestCard } from "@/lib/test-cards";
import type { Api, RatingSummary, ReviewEligibility } from "../contracts";
import { createStore, type Db, type StoredUser } from "../db";
import { ApiError } from "../errors";
import { hashPassword, verifyPassword } from "../password";
import {
  addressSchema,
  checkoutSchema,
  moderationSchema,
  orderStatusSchema,
  parseInput,
  profileSchema,
  rateSchema,
  reviewSchema,
  signInSchema,
  signUpSchema,
  stockSchema,
} from "../schemas";
import type { StorageDriver } from "../storage";
import { createSeedDb, DEMO_ACCOUNTS } from "./seed";

export const MAX_LINE_QUANTITY = 10;
const GUEST = "guest";

export type MockApiOptions = {
  driver: StorageDriver;
  /** Simulated round-trip in ms, [min, max]. Use [0, 0] in tests. */
  latency?: [number, number];
  now?: () => Date;
  /** Database key; lets tests run isolated stores side by side. */
  key?: string;
};

// ── Helpers (pure, operate on a Db) ────────────────────────────────────────

/** Never hand the password hash to callers. */
function publicUser(stored: StoredUser): User {
  const { password, ...user } = stored;
  void password;
  return user;
}

function currentUser(db: Readonly<Db>): StoredUser | null {
  return db.users.find((u) => u.id === db.sessionUserId) ?? null;
}

function requireUser(db: Readonly<Db>): StoredUser {
  const user = currentUser(db);
  if (!user) throw new ApiError("unauthorized", "Sign in required");
  return user;
}

function requireAdmin(db: Readonly<Db>): StoredUser {
  const user = requireUser(db);
  if (user.role !== "admin") throw new ApiError("forbidden", "Admins only");
  return user;
}

const cartKey = (db: Readonly<Db>) => db.sessionUserId ?? GUEST;

function sellableVariant(variantId: string) {
  const variant = variantById.get(variantId);
  const product = variant && productBySlug.get(variant.productSlug);
  if (!variant || !product || product.status !== "active") {
    throw new ApiError("not_found", `Unknown variant ${variantId}`);
  }
  return { variant, product };
}

/** Set a cart line, enforcing the per-line limit and live stock. */
function setLine(db: Db, key: string, variantId: string, quantity: number) {
  sellableVariant(variantId);
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_LINE_QUANTITY) {
    throw new ApiError("validation", "Quantity out of range", { max: MAX_LINE_QUANTITY });
  }
  const available = db.stock[variantId] ?? 0;
  if (quantity > available) {
    throw new ApiError("out_of_stock", "Not enough stock", { variantId, available });
  }
  const lines = (db.carts[key] ?? []).filter((l) => l.variantId !== variantId);
  // Keep the line's position when updating; append new lines.
  const index = (db.carts[key] ?? []).findIndex((l) => l.variantId === variantId);
  if (quantity > 0) lines.splice(index === -1 ? lines.length : index, 0, { variantId, quantity });
  db.carts[key] = lines;
}

/** Signing in moves the guest cart into the account (summing, capped by limit/stock). */
function mergeGuestCart(db: Db, userId: string) {
  const guest = db.carts[GUEST] ?? [];
  const lines = [...(db.carts[userId] ?? [])];
  for (const line of guest) {
    if (!variantById.has(line.variantId)) continue;
    const existing = lines.find((l) => l.variantId === line.variantId);
    const wanted = (existing?.quantity ?? 0) + line.quantity;
    const quantity = Math.min(wanted, MAX_LINE_QUANTITY, db.stock[line.variantId] ?? 0);
    if (existing) existing.quantity = quantity;
    else if (quantity > 0) lines.push({ variantId: line.variantId, quantity });
  }
  db.carts[userId] = lines.filter((l) => l.quantity > 0);
  delete db.carts[GUEST];
}

function canSeeOrder(db: Readonly<Db>, order: Order): boolean {
  const user = currentUser(db);
  if (user?.role === "admin") return true;
  if (user && order.userId === user.id) return true;
  return order.userId === null && db.guestOrders.includes(order.number);
}

function hasReceived(db: Readonly<Db>, userId: string, productSlug: string): boolean {
  return db.orders.some(
    (o) =>
      o.userId === userId &&
      ["paid", "shipped", "delivered"].includes(o.status) &&
      o.lines.some((l) => l.productSlug === productSlug),
  );
}

// ── API ────────────────────────────────────────────────────────────────────

export function createMockApi(options: MockApiOptions): Api {
  const { driver, latency = [150, 450], now = () => new Date(), key } = options;
  const store = createStore({ driver, key, seed: () => createSeedDb(now()) });

  /** Simulated network round-trip. */
  const network = () => {
    const [min, max] = latency;
    const ms = min + Math.random() * (max - min);
    return ms > 0 ? new Promise<void>((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
  };

  /** Run `fn` after a simulated round-trip. */
  async function call<T>(fn: () => Promise<T>): Promise<T> {
    await network();
    return fn();
  }

  const signInAs = (userId: string) =>
    store.write((db) => {
      db.sessionUserId = userId;
      mergeGuestCart(db, userId);
      return publicUser(db.users.find((u) => u.id === userId)!);
    });

  return {
    subscribe: store.subscribe,
    resetDemo: () => call(() => store.reset()),

    auth: {
      session: () =>
        call(() =>
          store.read((db) => {
            const user = currentUser(db);
            return user && publicUser(user);
          }),
        ),

      signUp: (input) =>
        call(async () => {
          const data = parseInput(signUpSchema, input);
          const password = await hashPassword(data.password);
          const userId = await store.write((db) => {
            if (db.users.some((u) => u.email === data.email)) {
              throw new ApiError("conflict", "Email already registered", { field: "email" });
            }
            const user: StoredUser = {
              id: `u_${crypto.randomUUID()}`,
              email: data.email,
              name: data.name,
              role: "customer",
              locale: data.locale,
              createdAt: now().toISOString(),
              addresses: [],
              defaultAddressId: null,
              password,
            };
            db.users.push(user);
            return user.id;
          });
          return signInAs(userId);
        }),

      signIn: (input) =>
        call(async () => {
          const data = parseInput(signInSchema, input);
          const user = await store.read((db) => db.users.find((u) => u.email === data.email));
          // Same error whether the email or the password is wrong (no account enumeration).
          if (!user?.password || !(await verifyPassword(data.password, user.password))) {
            throw new ApiError("unauthorized", "Invalid email or password");
          }
          return signInAs(user.id);
        }),

      signInAsDemo: (role) => call(() => signInAs(DEMO_ACCOUNTS[role].id)),

      signOut: () =>
        call(() =>
          store.write((db) => {
            db.sessionUserId = null;
          }),
        ),

      updateProfile: (input) =>
        call(() => {
          const data = parseInput(profileSchema, input);
          return store.write((db) => {
            const user = requireUser(db);
            Object.assign(user, data);
            return publicUser(user);
          });
        }),

      saveAddress: (input, opts = {}) =>
        call(() => {
          const data = parseInput(addressSchema, input);
          return store.write((db) => {
            const user = requireUser(db);
            const existing = input.id && user.addresses.find((a) => a.id === input.id);
            if (input.id && !existing) throw new ApiError("not_found", "Unknown address");
            const address = { ...data, id: existing ? existing.id : `addr_${crypto.randomUUID()}` };
            user.addresses = existing
              ? user.addresses.map((a) => (a.id === address.id ? address : a))
              : [...user.addresses, address];
            if (opts.makeDefault || !user.defaultAddressId) user.defaultAddressId = address.id;
            return address;
          });
        }),

      deleteAddress: (id) =>
        call(() =>
          store.write((db) => {
            const user = requireUser(db);
            if (!user.addresses.some((a) => a.id === id)) {
              throw new ApiError("not_found", "Unknown address");
            }
            user.addresses = user.addresses.filter((a) => a.id !== id);
            if (user.defaultAddressId === id) user.defaultAddressId = user.addresses[0]?.id ?? null;
          }),
        ),
    },

    catalog: {
      stock: () => call(() => store.read((db) => ({ ...db.stock }))),
    },

    cart: {
      get: () => call(() => store.read((db) => [...(db.carts[cartKey(db)] ?? [])])),

      add: (variantId, quantity = 1) =>
        call(() =>
          store.write((db) => {
            const key = cartKey(db);
            const current = db.carts[key]?.find((l) => l.variantId === variantId)?.quantity ?? 0;
            setLine(db, key, variantId, current + quantity);
            return db.carts[key]!;
          }),
        ),

      update: (variantId, quantity) =>
        call(() =>
          store.write((db) => {
            setLine(db, cartKey(db), variantId, quantity);
            return db.carts[cartKey(db)]!;
          }),
        ),

      remove: (variantId) =>
        call(() =>
          store.write((db) => {
            const key = cartKey(db);
            db.carts[key] = (db.carts[key] ?? []).filter((l) => l.variantId !== variantId);
            return db.carts[key];
          }),
        ),

      clear: () =>
        call(() =>
          store.write((db) => {
            db.carts[cartKey(db)] = [];
          }),
        ),
    },

    wishlist: {
      list: () => call(() => store.read((db) => [...(db.wishlists[requireUser(db).id] ?? [])])),

      toggle: (productSlug) =>
        call(() =>
          store.write((db) => {
            const user = requireUser(db);
            if (!productBySlug.has(productSlug)) throw new ApiError("not_found", "Unknown product");
            const list = db.wishlists[user.id] ?? [];
            const has = list.includes(productSlug);
            db.wishlists[user.id] = has
              ? list.filter((slug) => slug !== productSlug)
              : [productSlug, ...list];
            return !has;
          }),
        ),
    },

    orders: {
      place: (input) =>
        call(() => {
          const data = parseInput(checkoutSchema, input);
          return store.write((db) => {
            const user = currentUser(db);
            const lines: CartLine[] = db.carts[cartKey(db)] ?? [];
            if (lines.length === 0) throw new ApiError("cart_empty", "The cart is empty");

            // Re-check stock for every line before taking payment.
            const shortages = lines
              .filter((l) => l.quantity > (db.stock[l.variantId] ?? 0))
              .map((l) => ({ variantId: l.variantId, available: db.stock[l.variantId] ?? 0 }));
            if (shortages.length)
              throw new ApiError("out_of_stock", "Stock changed", { shortages });

            const items = lines.map((l) => ({
              ...sellableVariant(l.variantId),
              quantity: l.quantity,
            }));
            const zone = zoneForCountry(shippingZones, data.address.country);
            if (data.payment.method === "cod" && !canPayCashOnDelivery(zone, data.currency)) {
              throw new ApiError("payment_method_unavailable", "Cash on delivery unavailable");
            }

            // Prices come from the catalogue, never from the client.
            const totals = computeTotals({
              lines: items.map(({ product, variant, quantity }) => ({
                unitPriceMad: unitPriceMad(product, variant),
                quantity,
              })),
              currency: data.currency,
              rates: db.rates,
              zone,
            });

            let card: Order["card"] = null;
            if (data.payment.method === "card") {
              const charge = chargeTestCard(data.payment, now());
              if (!charge.ok) {
                throw new ApiError("payment_declined", "Card declined", { reason: charge.reason });
              }
              card = { brand: charge.brand, last4: charge.last4 };
            }

            const at = now().toISOString();
            const status = data.payment.method === "card" ? "paid" : "pending";
            const number = `NR-${db.nextOrderNumber++}`;
            const order: Order = {
              id: `ord_${crypto.randomUUID()}`,
              number,
              userId: user?.id ?? null,
              email: data.email,
              status,
              paymentMethod: data.payment.method,
              card,
              locale: data.locale,
              currency: data.currency,
              fxRate: totals.fxRate,
              lines: items.map(({ product, variant, quantity }, i) => ({
                productSlug: product.slug,
                variantId: variant.id,
                sku: variant.sku,
                name: product.name,
                colorName: colorByCode.get(variant.color)!.name,
                size: variant.size,
                image: (product.images.find((img) => img.color === variant.color) ??
                  product.images[0])!.src,
                unitPrice: totals.unitPrices[i]!,
                quantity,
              })),
              subtotal: totals.subtotal,
              shipping: totals.shipping,
              total: totals.total,
              totalBase: totals.totalBase,
              shippingZone: zone.code,
              address: data.address,
              createdAt: at,
              events: [{ status, at }],
            };

            // Card orders are paid now; COD orders reserve stock until delivery or cancellation.
            for (const { variant, quantity } of items) db.stock[variant.id]! -= quantity;
            db.orders.push(order);
            db.carts[cartKey(db)] = [];
            if (!user) db.guestOrders.push(number);
            return order;
          });
        }),

      listMine: () =>
        call(() =>
          store.read((db) => {
            const user = requireUser(db);
            return db.orders
              .filter((o) => o.userId === user.id)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          }),
        ),

      get: (number) =>
        call(() =>
          store.read((db) => {
            const order = db.orders.find((o) => o.number === number);
            // Not-found for orders the caller can't see, so numbers can't be probed.
            if (!order || !canSeeOrder(db, order)) throw new ApiError("not_found", "Unknown order");
            return order;
          }),
        ),
    },

    reviews: {
      list: (productSlug) =>
        call(() =>
          store.read((db) =>
            db.reviews
              .filter((r) => r.productSlug === productSlug && r.status === "approved")
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
          ),
        ),

      summaries: () =>
        call(() =>
          store.read((db) => {
            const sums = new Map<string, { total: number; count: number }>();
            for (const r of db.reviews) {
              if (r.status !== "approved") continue;
              const s = sums.get(r.productSlug) ?? { total: 0, count: 0 };
              s.total += r.rating;
              s.count += 1;
              sums.set(r.productSlug, s);
            }
            return Object.fromEntries(
              [...sums].map(([slug, s]): [string, RatingSummary] => [
                slug,
                { average: Math.round((s.total / s.count) * 10) / 10, count: s.count },
              ]),
            );
          }),
        ),

      eligibility: (productSlug) =>
        call(() =>
          store.read((db): ReviewEligibility => {
            const user = currentUser(db);
            if (!user) return "sign_in";
            if (db.reviews.some((r) => r.userId === user.id && r.productSlug === productSlug)) {
              return "already_reviewed";
            }
            return hasReceived(db, user.id, productSlug) ? "eligible" : "not_purchased";
          }),
        ),

      submit: (input) =>
        call(() => {
          const data = parseInput(reviewSchema, input);
          return store.write((db) => {
            const user = requireUser(db);
            if (!productBySlug.has(data.productSlug))
              throw new ApiError("not_found", "Unknown product");
            if (!hasReceived(db, user.id, data.productSlug)) {
              throw new ApiError("forbidden", "Only verified buyers can review");
            }
            if (
              db.reviews.some((r) => r.userId === user.id && r.productSlug === data.productSlug)
            ) {
              throw new ApiError("conflict", "Already reviewed");
            }
            const review = {
              ...data,
              id: `rev_${crypto.randomUUID()}`,
              userId: user.id,
              authorName: user.name,
              status: "pending" as const,
              createdAt: now().toISOString(),
            };
            db.reviews.push(review);
            return review;
          });
        }),
    },

    admin: {
      orders: () =>
        call(() =>
          store.read((db) => {
            requireAdmin(db);
            return [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          }),
        ),

      setOrderStatus: (number, status, note) =>
        call(() => {
          const data = parseInput(orderStatusSchema, { number, status, note });
          return store.write((db) => {
            requireAdmin(db);
            const order = db.orders.find((o) => o.number === data.number);
            if (!order) throw new ApiError("not_found", "Unknown order");
            if (!canTransition(order.status, data.status)) {
              throw new ApiError("conflict", "Status change not allowed", {
                from: order.status,
                to: data.status,
              });
            }
            // Cancelling releases the stock the order was holding.
            if (holdsStock(order.status) && !holdsStock(data.status)) {
              for (const line of order.lines) {
                db.stock[line.variantId] = (db.stock[line.variantId] ?? 0) + line.quantity;
              }
            }
            order.status = data.status;
            order.events.push({
              status: data.status,
              at: now().toISOString(),
              ...(data.note && { note: data.note }),
            });
            return structuredClone(order);
          });
        }),

      setStock: (variantId, stock) =>
        call(() => {
          const data = parseInput(stockSchema, { variantId, stock });
          return store.write((db) => {
            requireAdmin(db);
            if (!variantById.has(data.variantId))
              throw new ApiError("not_found", "Unknown variant");
            db.stock[data.variantId] = data.stock;
            return data.stock;
          });
        }),

      reviews: () =>
        call(() =>
          store.read((db) => {
            requireAdmin(db);
            return [...db.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          }),
        ),

      moderateReview: (id, status) =>
        call(() => {
          const data = parseInput(moderationSchema, { id, status });
          return store.write((db) => {
            requireAdmin(db);
            const review = db.reviews.find((r) => r.id === data.id);
            if (!review) throw new ApiError("not_found", "Unknown review");
            review.status = data.status;
            return { ...review };
          });
        }),

      customers: () =>
        call(() =>
          store.read((db) => {
            requireAdmin(db);
            return db.users.filter((u) => u.role === "customer").map(publicUser);
          }),
        ),
    },

    rates: {
      list: () => call(() => store.read((db) => structuredClone(db.rates))),

      update: (input) =>
        call(() => {
          const data = parseInput(rateSchema, input);
          return store.write((db) => {
            requireAdmin(db);
            if (data.currency === "MAD")
              throw new ApiError("validation", "MAD is the base currency");
            const rate = db.rates.find((r) => r.currency === data.currency);
            if (!rate) throw new ApiError("not_found", "Unknown currency");
            Object.assign(rate, data, { updatedAt: now().toISOString() });
            return { ...rate };
          });
        }),
    },
  };
}
