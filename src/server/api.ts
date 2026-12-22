/**
 * The API, implemented against Postgres.
 *
 * Every input is validated, every call checks the caller's session, and money is recomputed
 * from the catalogue (a bag holds only variant ids and quantities). Queries are always scoped
 * to the caller's store: the live one, or a demo visitor's own sandbox.
 */
import { randomUUID } from "node:crypto";
import { and, asc, avg, count, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { colorByCode, productBySlug, shippingZones, variantById } from "@/data";
import { canTransition, holdsStock } from "@/domain/order-status";
import type { Address, CartLine, Order, Review, User } from "@/domain/types";
import { canPayCashOnDelivery, computeTotals, unitPriceMad, zoneForCountry } from "@/lib/pricing";
import { chargeTestCard } from "@/lib/test-cards";
import type { ServerApi } from "@/services/contracts";
import { ApiError } from "@/services/errors";
import {
  addressSchema,
  checkoutSchema,
  demoRoleSchema,
  keySchema,
  moderationSchema,
  orderStatusSchema,
  parseInput,
  profileSchema,
  rateSchema,
  reviewSchema,
  signInSchema,
  signUpSchema,
  stockSchema,
} from "@/services/schemas";
import { hashPassword, verifyPassword } from "./auth";
import { LIVE_STORE, type Caller, type Context } from "./context";
import * as s from "./db/schema";
import type { Database } from "./db/types";
import { deleteAccount, restock } from "./privacy";
import { limit } from "./rate-limit";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "./seed";
import { createSandbox, insertOrders } from "./stores";

export const MAX_LINE_QUANTITY = 10;

type Owner = { userId: string } | { guestId: string };

// ── Rows to domain objects ─────────────────────────────────────────────────

/** Database nulls become absent optional fields. */
const optional = <K extends string, V>(key: K, value: V | null) =>
  (value === null ? {} : { [key]: value }) as { [P in K]?: V };

function toAddress(row: typeof s.addresses.$inferSelect): Address {
  return {
    id: row.id,
    fullName: row.fullName,
    phone: row.phone,
    line1: row.line1,
    city: row.city,
    country: row.country,
    ...optional("label", row.label),
    ...optional("line2", row.line2),
    ...optional("region", row.region),
    ...optional("postalCode", row.postalCode),
  };
}

function toReview(row: typeof s.reviews.$inferSelect): Review {
  const { storeId, title, createdAt, ...review } = row;
  void storeId;
  return { ...review, ...optional("title", title), createdAt: createdAt.toISOString() };
}

/** Public view of accounts: never includes the password hash. */
async function toUsers(db: Database, rows: Caller[]): Promise<User[]> {
  if (rows.length === 0) return [];
  const addresses = await db
    .select()
    .from(s.addresses)
    .where(
      inArray(
        s.addresses.userId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(asc(s.addresses.createdAt), asc(s.addresses.id));
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    locale: row.locale,
    createdAt: row.createdAt.toISOString(),
    addresses: addresses.filter((a) => a.userId === row.id).map(toAddress),
    defaultAddressId: row.defaultAddressId,
    ...(row.storeId !== LIVE_STORE && { demo: true }),
  }));
}

/** Complete orders matching a condition, newest first. */
async function findOrders(db: Database, where: SQL | undefined): Promise<Order[]> {
  const rows = await db.select().from(s.orders).where(where).orderBy(desc(s.orders.createdAt));
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const [lines, events] = await Promise.all([
    db
      .select()
      .from(s.orderLines)
      .where(inArray(s.orderLines.orderId, ids))
      .orderBy(asc(s.orderLines.position)),
    db
      .select()
      .from(s.orderEvents)
      .where(inArray(s.orderEvents.orderId, ids))
      .orderBy(asc(s.orderEvents.id)),
  ]);
  const linesByOrder = Map.groupBy(lines, (l) => l.orderId);
  const eventsByOrder = Map.groupBy(events, (e) => e.orderId);

  return rows.map(({ storeId, guestId, createdAt, ...order }) => {
    void storeId;
    void guestId;
    return {
      ...order,
      createdAt: createdAt.toISOString(),
      lines: (linesByOrder.get(order.id) ?? []).map(({ orderId, position, ...line }) => {
        void orderId;
        void position;
        return line;
      }),
      events: (eventsByOrder.get(order.id) ?? []).map((e) => ({
        status: e.status,
        at: e.at.toISOString(),
        ...optional("note", e.note),
      })),
    };
  });
}

// ── Rules ──────────────────────────────────────────────────────────────────

async function requireUser(ctx: Context): Promise<Caller> {
  const user = await ctx.currentUser();
  if (!user) throw new ApiError("unauthorized", "Sign in required");
  return user;
}

async function requireAdmin(ctx: Context): Promise<Caller> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") throw new ApiError("forbidden", "Admins only");
  return user;
}

function sellableVariant(variantId: string) {
  const variant = variantById.get(variantId);
  const product = variant && productBySlug.get(variant.productSlug);
  if (!variant || !product || product.status !== "active") {
    throw new ApiError("not_found", "Unknown variant");
  }
  return { variant, product };
}

async function stockOf(db: Database, storeId: string, variantId: string) {
  const [row] = await db
    .select({ quantity: s.stock.quantity })
    .from(s.stock)
    .where(and(eq(s.stock.storeId, storeId), eq(s.stock.variantId, variantId)));
  return row?.quantity ?? 0;
}

async function hasReceived(db: Database, userId: string, productSlug: string) {
  const [row] = await db
    .select({ id: s.orders.id })
    .from(s.orders)
    .innerJoin(s.orderLines, eq(s.orderLines.orderId, s.orders.id))
    .where(
      and(
        eq(s.orders.userId, userId),
        inArray(s.orders.status, ["paid", "shipped", "delivered"]),
        eq(s.orderLines.productSlug, productSlug),
      ),
    )
    .limit(1);
  return Boolean(row);
}

async function hasReviewed(db: Database, userId: string, productSlug: string) {
  const [row] = await db
    .select({ id: s.reviews.id })
    .from(s.reviews)
    .where(and(eq(s.reviews.userId, userId), eq(s.reviews.productSlug, productSlug)));
  return Boolean(row);
}

// ── Bags ───────────────────────────────────────────────────────────────────

const ownedBy = (owner: Owner) =>
  "userId" in owner ? eq(s.carts.userId, owner.userId) : eq(s.carts.guestId, owner.guestId);

const cartLines = (db: Database, cartId: string): Promise<CartLine[]> =>
  db
    .select({ variantId: s.cartLines.variantId, quantity: s.cartLines.quantity })
    .from(s.cartLines)
    .where(eq(s.cartLines.cartId, cartId))
    .orderBy(asc(s.cartLines.position));

/** Lock a bag for the rest of the transaction, so concurrent changes to it queue up. */
async function lockCart(tx: Database, owner: Owner): Promise<string | null> {
  const [cart] = await tx
    .select({ id: s.carts.id })
    .from(s.carts)
    .where(ownedBy(owner))
    .for("update");
  return cart?.id ?? null;
}

async function ensureCart(tx: Database, owner: Owner): Promise<string> {
  await tx
    .insert(s.carts)
    .values({ id: `cart_${randomUUID()}`, ...owner })
    .onConflictDoNothing();
  return (await lockCart(tx, owner))!;
}

/** Set a line, or remove it at 0. An updated line keeps its place in the bag. */
async function writeLine(tx: Database, cartId: string, variantId: string, quantity: number) {
  if (quantity <= 0) {
    await tx
      .delete(s.cartLines)
      .where(and(eq(s.cartLines.cartId, cartId), eq(s.cartLines.variantId, variantId)));
    return;
  }
  await tx
    .insert(s.cartLines)
    .values({ cartId, variantId, quantity })
    .onConflictDoUpdate({
      target: [s.cartLines.cartId, s.cartLines.variantId],
      set: { quantity },
    });
}

/** Signing in moves the guest bag into the account (summing, capped by limit and stock). */
async function mergeGuestCart(ctx: Context, user: { id: string; storeId: string }) {
  const guestId = ctx.guestId();
  if (!guestId) return;
  await ctx.db.transaction(async (tx) => {
    const guestCart = await lockCart(tx, { guestId });
    if (!guestCart) return;
    const guestLines = await cartLines(tx, guestCart);
    if (guestLines.length > 0) {
      const cart = await ensureCart(tx, { userId: user.id });
      const existing = new Map(
        (await cartLines(tx, cart)).map((l) => [l.variantId, l.quantity] as const),
      );
      for (const line of guestLines) {
        if (!variantById.has(line.variantId)) continue;
        const quantity = Math.min(
          (existing.get(line.variantId) ?? 0) + line.quantity,
          MAX_LINE_QUANTITY,
          await stockOf(tx, user.storeId, line.variantId),
        );
        await writeLine(tx, cart, line.variantId, quantity);
      }
    }
    await tx.delete(s.carts).where(eq(s.carts.id, guestCart));
  });
}

// ── API ────────────────────────────────────────────────────────────────────

export function createServerApi(ctx: Context): ServerApi {
  const { db, now } = ctx;

  /** The bag's owner, or null for a visitor who has none yet. */
  async function cartOwner(): Promise<Owner | null> {
    const user = await ctx.currentUser();
    if (user) return { userId: user.id };
    const guestId = ctx.guestId();
    return guestId ? { guestId } : null;
  }

  /** Change one line, enforcing the per-line limit and live stock. */
  async function changeLine(variantId: string, next: (current: number) => number) {
    sellableVariant(variantId);
    const storeId = await ctx.storeId();
    const user = await ctx.currentUser();
    const owner = user ? { userId: user.id } : { guestId: await ctx.ensureGuest() };
    return db.transaction(async (tx) => {
      const cart = await ensureCart(tx, owner);
      const lines = await cartLines(tx, cart);
      const quantity = next(lines.find((l) => l.variantId === variantId)?.quantity ?? 0);
      if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_LINE_QUANTITY) {
        throw new ApiError("validation", "Quantity out of range", { max: MAX_LINE_QUANTITY });
      }
      const available = await stockOf(tx, storeId, variantId);
      if (quantity > available) {
        throw new ApiError("out_of_stock", "Not enough stock", { variantId, available });
      }
      await writeLine(tx, cart, variantId, quantity);
      return cartLines(tx, cart);
    });
  }

  async function signInAs(user: Caller): Promise<User> {
    await ctx.startSession(user.id);
    await mergeGuestCart(ctx, user);
    return (await toUsers(db, [user]))[0]!;
  }

  /** Demo accounts live in a sandbox that belongs to this browser alone. */
  async function signInAsDemo(role: "customer" | "admin"): Promise<User> {
    let storeId = await ctx.sandboxId();
    if (!storeId) {
      await limit(ctx, "sandbox", ctx.ip, { max: 30, minutes: 60 });
      storeId = await createSandbox(db, now());
      ctx.rememberSandbox(storeId);
    }
    const [user] = await db
      .select()
      .from(s.users)
      .where(and(eq(s.users.storeId, storeId), eq(s.users.email, DEMO_ACCOUNTS[role].email)));
    return signInAs(user!);
  }

  const demoRoleFor = (email: string) =>
    (["customer", "admin"] as const).find((role) => DEMO_ACCOUNTS[role].email === email);

  async function listRates(storeId: string, conn: Database = db) {
    const rows = await conn
      .select()
      .from(s.exchangeRates)
      .where(eq(s.exchangeRates.storeId, storeId))
      .orderBy(asc(s.exchangeRates.currency));
    return rows.map((r) => ({
      currency: r.currency,
      rate: r.rate,
      rounding: r.rounding,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  return {
    auth: {
      async session() {
        const user = await ctx.currentUser();
        return user && (await toUsers(db, [user]))[0]!;
      },

      async signUp(input) {
        const data = parseInput(signUpSchema, input);
        await limit(ctx, "sign-up", ctx.ip, { max: 20, minutes: 60 });
        const taken = () =>
          new ApiError("conflict", "Email already registered", { field: "email" });
        if (demoRoleFor(data.email)) throw taken();
        const [user] = await db
          .insert(s.users)
          .values({
            id: `u_${randomUUID()}`,
            storeId: LIVE_STORE,
            email: data.email,
            name: data.name,
            role: "customer",
            locale: data.locale,
            passwordHash: await hashPassword(data.password),
            createdAt: now(),
          })
          .onConflictDoNothing()
          .returning();
        if (!user) throw taken();
        return signInAs(user);
      },

      async signIn(input) {
        const data = parseInput(signInSchema, input);
        await limit(ctx, "sign-in-ip", ctx.ip, { max: 60, minutes: 15 });
        await limit(ctx, "sign-in", `${ctx.ip} ${data.email}`, { max: 10, minutes: 15 });

        const demoRole = demoRoleFor(data.email);
        if (demoRole && data.password === DEMO_PASSWORD) return signInAsDemo(demoRole);

        const [user] = await db
          .select()
          .from(s.users)
          .where(and(eq(s.users.storeId, LIVE_STORE), eq(s.users.email, data.email)));
        // Same error, and same work, whether the email or the password is wrong.
        const valid = await verifyPassword(data.password, user?.passwordHash ?? null);
        if (!user || !valid) throw new ApiError("unauthorized", "Invalid email or password");
        return signInAs(user);
      },

      signInAsDemo: async (role) => signInAsDemo(parseInput(demoRoleSchema, role)),

      signOut: () => ctx.endSession(),

      async updateProfile(input) {
        const data = parseInput(profileSchema, input);
        const user = await requireUser(ctx);
        const rows = await db.update(s.users).set(data).where(eq(s.users.id, user.id)).returning();
        return (await toUsers(db, rows))[0]!;
      },

      async deleteAccount(input) {
        const password = parseInput(signInSchema.shape.password, input);
        const user = await requireUser(ctx);
        // Sandboxes are reset instead, and the store must not lose its admin by accident.
        if (user.storeId !== LIVE_STORE || user.role === "admin") {
          throw new ApiError("forbidden", "This account can't be deleted here");
        }
        await limit(ctx, "delete-account", user.id, { max: 10, minutes: 15 });
        if (!(await verifyPassword(password, user.passwordHash))) {
          throw new ApiError("unauthorized", "Wrong password");
        }
        await deleteAccount(db, user.id, user.storeId, now());
        await ctx.endSession();
      },

      async saveAddress(input, options) {
        const data = parseInput(addressSchema, input);
        const id = input.id === undefined ? null : parseInput(keySchema, input.id);
        const user = await requireUser(ctx);
        // Explicit nulls, so clearing an optional field on edit really clears it.
        const values = {
          ...data,
          label: data.label ?? null,
          line2: data.line2 ?? null,
          region: data.region ?? null,
          postalCode: data.postalCode ?? null,
        };
        return db.transaction(async (tx) => {
          const [row] = id
            ? await tx
                .update(s.addresses)
                .set(values)
                .where(and(eq(s.addresses.id, id), eq(s.addresses.userId, user.id)))
                .returning()
            : await tx
                .insert(s.addresses)
                .values({
                  ...values,
                  id: `addr_${randomUUID()}`,
                  userId: user.id,
                  createdAt: now(),
                })
                .returning();
          if (!row) throw new ApiError("not_found", "Unknown address");
          if (options?.makeDefault === true || !user.defaultAddressId) {
            await tx
              .update(s.users)
              .set({ defaultAddressId: row.id })
              .where(eq(s.users.id, user.id));
          }
          return toAddress(row);
        });
      },

      async deleteAddress(input) {
        const id = parseInput(keySchema, input);
        const user = await requireUser(ctx);
        await db.transaction(async (tx) => {
          const deleted = await tx
            .delete(s.addresses)
            .where(and(eq(s.addresses.id, id), eq(s.addresses.userId, user.id)))
            .returning({ id: s.addresses.id });
          if (deleted.length === 0) throw new ApiError("not_found", "Unknown address");
          if (user.defaultAddressId !== id) return;
          const [next] = await tx
            .select({ id: s.addresses.id })
            .from(s.addresses)
            .where(eq(s.addresses.userId, user.id))
            .orderBy(asc(s.addresses.createdAt), asc(s.addresses.id))
            .limit(1);
          await tx
            .update(s.users)
            .set({ defaultAddressId: next?.id ?? null })
            .where(eq(s.users.id, user.id));
        });
      },
    },

    catalog: {
      async stock() {
        const rows = await db
          .select()
          .from(s.stock)
          .where(eq(s.stock.storeId, await ctx.storeId()));
        return Object.fromEntries(rows.map((r) => [r.variantId, r.quantity]));
      },
    },

    cart: {
      async get() {
        const owner = await cartOwner();
        if (!owner) return [];
        return db
          .select({ variantId: s.cartLines.variantId, quantity: s.cartLines.quantity })
          .from(s.cartLines)
          .innerJoin(s.carts, eq(s.carts.id, s.cartLines.cartId))
          .where(ownedBy(owner))
          .orderBy(asc(s.cartLines.position));
      },

      add: async (variantId, quantity = 1) =>
        changeLine(parseInput(keySchema, variantId), (current) => current + quantity),

      update: async (variantId, quantity) =>
        changeLine(parseInput(keySchema, variantId), () => quantity),

      async remove(input) {
        const variantId = parseInput(keySchema, input);
        const owner = await cartOwner();
        if (!owner) return [];
        return db.transaction(async (tx) => {
          const cart = await lockCart(tx, owner);
          if (!cart) return [];
          await writeLine(tx, cart, variantId, 0);
          return cartLines(tx, cart);
        });
      },

      async clear() {
        const owner = await cartOwner();
        if (owner) await db.delete(s.carts).where(ownedBy(owner));
      },
    },

    wishlist: {
      async list() {
        const user = await requireUser(ctx);
        const rows = await db
          .select({ slug: s.wishlistItems.productSlug })
          .from(s.wishlistItems)
          .where(eq(s.wishlistItems.userId, user.id))
          .orderBy(desc(s.wishlistItems.position));
        return rows.map((r) => r.slug);
      },

      async toggle(input) {
        const productSlug = parseInput(keySchema, input);
        const user = await requireUser(ctx);
        if (!productBySlug.has(productSlug)) throw new ApiError("not_found", "Unknown product");
        const removed = await db
          .delete(s.wishlistItems)
          .where(
            and(eq(s.wishlistItems.userId, user.id), eq(s.wishlistItems.productSlug, productSlug)),
          )
          .returning({ slug: s.wishlistItems.productSlug });
        if (removed.length > 0) return false;
        await db
          .insert(s.wishlistItems)
          .values({ userId: user.id, productSlug })
          .onConflictDoNothing();
        return true;
      },
    },

    orders: {
      async place(input) {
        const data = parseInput(checkoutSchema, input);
        const user = await ctx.currentUser();
        const storeId = await ctx.storeId();
        const owner = await cartOwner();
        if (!owner) throw new ApiError("cart_empty", "The cart is empty");
        await limit(ctx, "order", ctx.ip, { max: 30, minutes: 60 });

        // All or nothing: any error below leaves the bag and the stock untouched.
        return db.transaction(async (tx) => {
          // Locking the bag also makes a double click place a single order.
          const cart = await lockCart(tx, owner);
          const lines = cart ? await cartLines(tx, cart) : [];
          if (!cart || lines.length === 0) throw new ApiError("cart_empty", "The cart is empty");

          // Lock the stock rows (always in the same order, to avoid deadlocks), then check them.
          const stockRows = await tx
            .select()
            .from(s.stock)
            .where(
              and(
                eq(s.stock.storeId, storeId),
                inArray(
                  s.stock.variantId,
                  lines.map((l) => l.variantId),
                ),
              ),
            )
            .orderBy(asc(s.stock.variantId))
            .for("update");
          const available = new Map(stockRows.map((r) => [r.variantId, r.quantity]));
          const shortages = lines
            .filter((l) => l.quantity > (available.get(l.variantId) ?? 0))
            .map((l) => ({ variantId: l.variantId, available: available.get(l.variantId) ?? 0 }));
          if (shortages.length) throw new ApiError("out_of_stock", "Stock changed", { shortages });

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
            rates: await listRates(storeId, tx),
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

          const [store] = await tx
            .update(s.stores)
            .set({ nextOrderNumber: sql`${s.stores.nextOrderNumber} + 1` })
            .where(eq(s.stores.id, storeId))
            .returning({ next: s.stores.nextOrderNumber });

          const at = now().toISOString();
          const status = data.payment.method === "card" ? "paid" : "pending";
          const order: Order = {
            id: `ord_${randomUUID()}`,
            number: `NR-${store!.next - 1}`,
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
          for (const { variant, quantity } of items) {
            await tx
              .update(s.stock)
              .set({ quantity: sql`${s.stock.quantity} - ${quantity}` })
              .where(and(eq(s.stock.storeId, storeId), eq(s.stock.variantId, variant.id)));
          }
          await insertOrders(tx, storeId, [order], "guestId" in owner ? owner.guestId : null);
          await tx.delete(s.cartLines).where(eq(s.cartLines.cartId, cart));
          return order;
        });
      },

      async listMine() {
        const user = await requireUser(ctx);
        return findOrders(db, eq(s.orders.userId, user.id));
      },

      async get(input) {
        const number = parseInput(keySchema, input);
        const user = await ctx.currentUser();
        const guestId = ctx.guestId();
        const [row] = await db
          .select({ id: s.orders.id, userId: s.orders.userId, guestId: s.orders.guestId })
          .from(s.orders)
          .where(and(eq(s.orders.storeId, await ctx.storeId()), eq(s.orders.number, number)));
        const visible =
          row &&
          (user?.role === "admin" ||
            (user !== null && row.userId === user.id) ||
            (guestId !== null && row.guestId === guestId));
        // Not-found for orders the caller can't see, so numbers can't be probed.
        if (!visible) throw new ApiError("not_found", "Unknown order");
        return (await findOrders(db, eq(s.orders.id, row.id)))[0]!;
      },
    },

    reviews: {
      async list(input) {
        const productSlug = parseInput(keySchema, input);
        const rows = await db
          .select()
          .from(s.reviews)
          .where(
            and(
              eq(s.reviews.storeId, await ctx.storeId()),
              eq(s.reviews.productSlug, productSlug),
              eq(s.reviews.status, "approved"),
            ),
          )
          .orderBy(desc(s.reviews.createdAt));
        // Public: the author's name is enough, no account ids.
        return rows.map((row) => ({ ...toReview(row), userId: null }));
      },

      async summaries() {
        const rows = await db
          .select({
            slug: s.reviews.productSlug,
            average: avg(s.reviews.rating).mapWith(Number),
            count: count(),
          })
          .from(s.reviews)
          .where(and(eq(s.reviews.storeId, await ctx.storeId()), eq(s.reviews.status, "approved")))
          .groupBy(s.reviews.productSlug);
        return Object.fromEntries(
          rows.map((r) => [r.slug, { average: Math.round(r.average * 10) / 10, count: r.count }]),
        );
      },

      async eligibility(input) {
        const productSlug = parseInput(keySchema, input);
        const user = await ctx.currentUser();
        if (!user) return "sign_in";
        if (await hasReviewed(db, user.id, productSlug)) return "already_reviewed";
        return (await hasReceived(db, user.id, productSlug)) ? "eligible" : "not_purchased";
      },

      async submit(input) {
        const data = parseInput(reviewSchema, input);
        const user = await requireUser(ctx);
        if (!productBySlug.has(data.productSlug))
          throw new ApiError("not_found", "Unknown product");
        if (!(await hasReceived(db, user.id, data.productSlug))) {
          throw new ApiError("forbidden", "Only verified buyers can review");
        }
        const [review] = await db
          .insert(s.reviews)
          .values({
            ...data,
            id: `rev_${randomUUID()}`,
            storeId: user.storeId,
            userId: user.id,
            authorName: user.name,
            status: "pending",
            createdAt: now(),
          })
          .onConflictDoNothing()
          .returning();
        if (!review) throw new ApiError("conflict", "Already reviewed");
        return toReview(review);
      },
    },

    rates: {
      list: async () => listRates(await ctx.storeId()),

      async update(input) {
        const data = parseInput(rateSchema, input);
        const { storeId } = await requireAdmin(ctx);
        if (data.currency === "MAD") throw new ApiError("validation", "MAD is the base currency");
        const [rate] = await db
          .update(s.exchangeRates)
          .set({ rate: data.rate, rounding: data.rounding, updatedAt: now() })
          .where(
            and(eq(s.exchangeRates.storeId, storeId), eq(s.exchangeRates.currency, data.currency)),
          )
          .returning();
        if (!rate) throw new ApiError("not_found", "Unknown currency");
        if (storeId === LIVE_STORE) ctx.onLiveRatesChanged?.();
        return { ...data, updatedAt: rate.updatedAt.toISOString() };
      },
    },

    admin: {
      async orders() {
        const { storeId } = await requireAdmin(ctx);
        return findOrders(db, eq(s.orders.storeId, storeId));
      },

      async setOrderStatus(number, status, note) {
        const data = parseInput(orderStatusSchema, { number, status, note: note ?? undefined });
        const { storeId } = await requireAdmin(ctx);
        const id = await db.transaction(async (tx) => {
          const [order] = await tx
            .select({ id: s.orders.id, status: s.orders.status })
            .from(s.orders)
            .where(and(eq(s.orders.storeId, storeId), eq(s.orders.number, data.number)))
            .for("update");
          if (!order) throw new ApiError("not_found", "Unknown order");
          if (!canTransition(order.status, data.status)) {
            throw new ApiError("conflict", "Status change not allowed", {
              from: order.status,
              to: data.status,
            });
          }
          // Cancelling releases the stock the order was holding.
          if (holdsStock(order.status) && !holdsStock(data.status)) {
            await restock(tx, storeId, order.id);
          }
          await tx.update(s.orders).set({ status: data.status }).where(eq(s.orders.id, order.id));
          await tx
            .insert(s.orderEvents)
            .values({ orderId: order.id, status: data.status, at: now(), note: data.note });
          return order.id;
        });
        return (await findOrders(db, eq(s.orders.id, id)))[0]!;
      },

      async setStock(variantId, stock) {
        const data = parseInput(stockSchema, { variantId, stock });
        const { storeId } = await requireAdmin(ctx);
        if (!variantById.has(data.variantId)) throw new ApiError("not_found", "Unknown variant");
        await db
          .insert(s.stock)
          .values({ storeId, variantId: data.variantId, quantity: data.stock })
          .onConflictDoUpdate({
            target: [s.stock.storeId, s.stock.variantId],
            set: { quantity: data.stock },
          });
        return data.stock;
      },

      async reviews() {
        const { storeId } = await requireAdmin(ctx);
        const rows = await db
          .select()
          .from(s.reviews)
          .where(eq(s.reviews.storeId, storeId))
          .orderBy(desc(s.reviews.createdAt));
        return rows.map(toReview);
      },

      async moderateReview(id, status) {
        const data = parseInput(moderationSchema, { id, status });
        const { storeId } = await requireAdmin(ctx);
        const [review] = await db
          .update(s.reviews)
          .set({ status: data.status })
          .where(and(eq(s.reviews.storeId, storeId), eq(s.reviews.id, data.id)))
          .returning();
        if (!review) throw new ApiError("not_found", "Unknown review");
        return toReview(review);
      },

      async customers() {
        const { storeId } = await requireAdmin(ctx);
        const rows = await db
          .select()
          .from(s.users)
          .where(and(eq(s.users.storeId, storeId), eq(s.users.role, "customer")));
        return toUsers(db, rows);
      },
    },

    demo: {
      async reset() {
        const user = await requireUser(ctx);
        if (user.storeId === LIVE_STORE) {
          throw new ApiError("forbidden", "Only demo sandboxes can be reset");
        }
        // Cascades to everything in the sandbox, sessions included.
        await db
          .delete(s.stores)
          .where(and(eq(s.stores.id, user.storeId), eq(s.stores.kind, "sandbox")));
        ctx.forgetSandbox();
        await ctx.endSession();
      },
    },
  };
}
