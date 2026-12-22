/** Creating stores: the permanent live one, and the demo sandboxes. */
import { randomUUID } from "node:crypto";
import { and, eq, lt, notExists } from "drizzle-orm";
import { defaultExchangeRates, variantById } from "@/data";
import type { Order } from "@/domain/types";
import { createToken } from "./auth";
import { GUEST_DAYS, LIVE_STORE, SANDBOX_DAYS } from "./context";
import * as s from "./db/schema";
import type { Database } from "./db/types";
import { createSeed, FIRST_ORDER_NUMBER } from "./seed";

const DAY = 86_400_000;

const stockRows = (storeId: string) =>
  [...variantById.values()].map((v) => ({ storeId, variantId: v.id, quantity: v.stock }));

const rateRows = (storeId: string) =>
  defaultExchangeRates.map((r) => ({ ...r, storeId, updatedAt: new Date(r.updatedAt) }));

/** Insert complete orders (lines and history included). */
export async function insertOrders(
  db: Database,
  storeId: string,
  orders: readonly Order[],
  guestId: string | null = null,
) {
  await db.insert(s.orders).values(
    orders.map(({ lines, events, ...order }) => {
      void lines;
      void events;
      return { ...order, storeId, guestId, createdAt: new Date(order.createdAt) };
    }),
  );
  await db
    .insert(s.orderLines)
    .values(
      orders.flatMap((o) => o.lines.map((l, position) => ({ ...l, orderId: o.id, position }))),
    );
  await db
    .insert(s.orderEvents)
    .values(
      orders.flatMap((o) => o.events.map((e) => ({ ...e, orderId: o.id, at: new Date(e.at) }))),
    );
}

/**
 * Make sure the live store exists and has a stock row for every variant. Safe to run on
 * every deploy: it never overwrites stock, rates or reviews. A new store starts with the
 * sample reviews, but no orders and no accounts.
 */
export async function ensureLiveStore(db: Database, now = new Date()) {
  await db.transaction(async (tx) => {
    const created = await tx
      .insert(s.stores)
      .values({
        id: LIVE_STORE,
        kind: "live",
        nextOrderNumber: FIRST_ORDER_NUMBER,
        createdAt: now,
      })
      .onConflictDoNothing()
      .returning({ id: s.stores.id });
    if (created.length > 0) {
      const samples = createSeed(now).reviews.filter((r) => r.status === "approved");
      await tx.insert(s.exchangeRates).values(rateRows(LIVE_STORE));
      await tx.insert(s.reviews).values(
        samples.map((r) => ({
          ...r,
          id: `rev_${randomUUID()}`,
          storeId: LIVE_STORE,
          userId: null,
          createdAt: new Date(r.createdAt),
        })),
      );
    }
    await tx.insert(s.stock).values(stockRows(LIVE_STORE)).onConflictDoNothing();
  });
}

/**
 * A private, pre-filled store for one demo visitor. The id is a secret (it is kept in an
 * http-only cookie), so seeded rows get ids of their own.
 */
export async function createSandbox(db: Database, now: Date): Promise<string> {
  const storeId = `sb_${createToken()}`;
  const seed = createSeed(now);
  const prefix = randomUUID();
  const id = (seedId: string) => `${seedId}_${prefix}`;

  await db.transaction(async (tx) => {
    await tx.insert(s.stores).values({
      id: storeId,
      kind: "sandbox",
      nextOrderNumber: FIRST_ORDER_NUMBER + seed.orders.length,
      createdAt: now,
      expiresAt: new Date(now.getTime() + SANDBOX_DAYS * DAY),
    });
    await tx.insert(s.users).values(
      seed.users.map(({ addresses, ...u }) => {
        void addresses;
        return {
          ...u,
          id: id(u.id),
          storeId,
          defaultAddressId: u.defaultAddressId && id(u.defaultAddressId),
          createdAt: new Date(u.createdAt),
        };
      }),
    );
    await tx
      .insert(s.addresses)
      .values(
        seed.users.flatMap((u) =>
          u.addresses.map((a) => ({ ...a, id: id(a.id), userId: id(u.id) })),
        ),
      );
    await tx
      .insert(s.wishlistItems)
      .values(
        seed.wishlist.map((item) => ({ userId: id(item.userId), productSlug: item.productSlug })),
      );
    await insertOrders(
      tx,
      storeId,
      seed.orders.map((o) => ({ ...o, id: id(o.id), userId: o.userId && id(o.userId) })),
    );
    await tx.insert(s.reviews).values(
      seed.reviews.map((r) => ({
        ...r,
        id: id(r.id),
        storeId,
        userId: r.userId && id(r.userId),
        createdAt: new Date(r.createdAt),
      })),
    );
    await tx.insert(s.stock).values(stockRows(storeId));
    await tx.insert(s.exchangeRates).values(rateRows(storeId));
  });
  return storeId;
}

/** Housekeeping, run when a sandbox is created: drops everything past its date. */
export async function deleteExpired(db: Database, now: Date) {
  await db.delete(s.stores).where(and(eq(s.stores.kind, "sandbox"), lt(s.stores.expiresAt, now)));
  await db.delete(s.sessions).where(lt(s.sessions.expiresAt, now));
  await db.delete(s.rateLimits).where(lt(s.rateLimits.expiresAt, now));
  await db
    .delete(s.guests)
    .where(
      and(
        lt(s.guests.createdAt, new Date(now.getTime() - GUEST_DAYS * DAY)),
        notExists(db.select().from(s.orders).where(eq(s.orders.guestId, s.guests.id))),
      ),
    );
}
