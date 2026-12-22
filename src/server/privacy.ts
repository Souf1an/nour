/** Removing personal data: account deletion, and the automatic clean-up. */
import { and, asc, eq, inArray, isNull, lt, ne, sql, type SQL } from "drizzle-orm";
import { GUEST_DAYS, LIVE_STORE } from "./context";
import * as s from "./db/schema";
import type { Database } from "./db/types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Stands in for the email of an order whose personal details were removed. */
export const REMOVED_EMAIL = "removed@nour.example.com";
const REMOVED = "–";

/** Put the items of an order back in stock. */
export async function restock(tx: Database, storeId: string, orderId: string) {
  const lines = await tx
    .select({ variantId: s.orderLines.variantId, quantity: s.orderLines.quantity })
    .from(s.orderLines)
    .where(eq(s.orderLines.orderId, orderId))
    .orderBy(asc(s.orderLines.variantId));
  for (const line of lines) {
    await tx
      .update(s.stock)
      .set({ quantity: sql`${s.stock.quantity} + ${line.quantity}` })
      .where(and(eq(s.stock.storeId, storeId), eq(s.stock.variantId, line.variantId)));
  }
}

/** Keep what the books need (items, amounts, country) and remove who bought it. */
async function anonymizeOrders(tx: Database, where: SQL | undefined) {
  const rows = await tx
    .update(s.orders)
    .set({
      email: REMOVED_EMAIL,
      card: sql`jsonb_set(${s.orders.card}, '{last4}', '"••••"')`,
      address: sql`jsonb_build_object(
        'fullName', ${REMOVED}::text, 'phone', ${REMOVED}::text, 'line1', ${REMOVED}::text,
        'city', ${REMOVED}::text, 'country', ${s.orders.address}->>'country')`,
    })
    .where(where)
    .returning({ id: s.orders.id });
  if (rows.length === 0) return;
  // Notes are free text, so they may name the customer.
  await tx
    .update(s.orderEvents)
    .set({ note: null })
    .where(
      inArray(
        s.orderEvents.orderId,
        rows.map((r) => r.id),
      ),
    );
}

/**
 * Delete an account for good. Orders that haven't shipped are cancelled and restocked; all of
 * them stay, without personal details. Reviews go, and so does everything that cascades from
 * the user: addresses, bag, wishlist and every session.
 */
export async function deleteAccount(db: Database, userId: string, storeId: string, now: Date) {
  await db.transaction(async (tx) => {
    // Blocks an order being placed at the same moment.
    await tx.select({ id: s.users.id }).from(s.users).where(eq(s.users.id, userId)).for("update");
    const open = await tx
      .select({ id: s.orders.id })
      .from(s.orders)
      .where(and(eq(s.orders.userId, userId), inArray(s.orders.status, ["pending", "paid"])))
      .for("update");
    for (const { id } of open) {
      await restock(tx, storeId, id);
      await tx.update(s.orders).set({ status: "cancelled" }).where(eq(s.orders.id, id));
      await tx.insert(s.orderEvents).values({ orderId: id, status: "cancelled", at: now });
    }
    await anonymizeOrders(tx, eq(s.orders.userId, userId));
    await tx.delete(s.reviews).where(eq(s.reviews.userId, userId));
    await tx.delete(s.users).where(eq(s.users.id, userId));
  });
}

/** Drops everything past its date: sandboxes, sessions, old guests and their details. */
export async function deleteExpired(db: Database, now: Date) {
  const guestLimit = new Date(now.getTime() - GUEST_DAYS * DAY);
  await db.delete(s.stores).where(and(eq(s.stores.kind, "sandbox"), lt(s.stores.expiresAt, now)));
  await db.delete(s.sessions).where(lt(s.sessions.expiresAt, now));
  await db.delete(s.rateLimits).where(lt(s.rateLimits.expiresAt, now));
  await db.transaction((tx) =>
    anonymizeOrders(
      tx,
      and(
        eq(s.orders.storeId, LIVE_STORE),
        isNull(s.orders.userId),
        lt(s.orders.createdAt, guestLimit),
        ne(s.orders.email, REMOVED_EMAIL),
      ),
    ),
  );
  await db.delete(s.guests).where(lt(s.guests.createdAt, guestLimit));
}

let nextCheck = 0;

/**
 * Runs the clean-up at most once an hour, whichever visitor comes first. Each server instance
 * looks once an hour; the database row decides which one does the work.
 */
export async function hourlyCleanUp(db: Database, now = new Date()) {
  if (now.getTime() < nextCheck) return;
  nextCheck = now.getTime() + HOUR;
  const claimed = await db
    .insert(s.rateLimits)
    .values({ key: "clean-up", count: 1, expiresAt: new Date(now.getTime() + HOUR) })
    .onConflictDoUpdate({
      target: s.rateLimits.key,
      set: { expiresAt: sql`excluded.expires_at` },
      setWhere: lt(s.rateLimits.expiresAt, now),
    })
    .returning({ key: s.rateLimits.key });
  if (claimed.length > 0) await deleteExpired(db, now);
}
