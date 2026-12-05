/**
 * The mock database: one versioned JSON document in localStorage.
 *
 * - `read` / `write` behave like transactions: `write` runs against a copy and only
 *   commits (persists and notifies subscribers) if the callback doesn't throw, so a
 *   failed checkout never leaves half-updated stock behind.
 * - A missing, corrupt or outdated document is replaced by a fresh seed.
 * - Other tabs' writes are picked up through the storage event.
 */
import type { CartLine, ExchangeRate, Order, Review, User } from "@/domain/types";
import type { PasswordHash } from "./password";
import type { StorageDriver } from "./storage";

export const DB_KEY = "nour:db";
export const DB_VERSION = 1;

export type StoredUser = User & { password: PasswordHash | null };

export type Db = {
  version: number;
  seededAt: string;
  users: StoredUser[];
  sessionUserId: string | null;
  /** Keyed by user id, or "guest" for the signed-out cart. */
  carts: Record<string, CartLine[]>;
  wishlists: Record<string, string[]>;
  orders: Order[];
  reviews: Review[];
  /** Live stock per variant id. */
  stock: Record<string, number>;
  rates: ExchangeRate[];
  nextOrderNumber: number;
  /** Orders placed as a guest in this browser (lets the guest view their confirmation). */
  guestOrders: string[];
};

export type Store = {
  read<T>(fn: (db: Readonly<Db>) => T): Promise<T>;
  write<T>(fn: (db: Db) => T): Promise<T>;
  /** Latest committed state, or null before first load (for useSyncExternalStore). */
  snapshot(): Db | null;
  subscribe(listener: () => void): () => void;
  /** Discard everything and re-seed. */
  reset(): Promise<void>;
};

export function createStore(options: {
  driver: StorageDriver;
  seed: () => Promise<Db>;
  key?: string;
}): Store {
  const { driver, seed, key = DB_KEY } = options;
  const listeners = new Set<() => void>();
  let db: Db | null = null;
  let loading: Promise<Db> | null = null;

  const notify = () => listeners.forEach((listener) => listener());

  function parse(raw: string | null): Db | null {
    if (!raw) return null;
    try {
      const value = JSON.parse(raw) as Partial<Db>;
      return value.version === DB_VERSION ? (value as Db) : null;
    } catch {
      return null;
    }
  }

  function commit(next: Db) {
    db = next;
    driver.write(key, JSON.stringify(next));
    notify();
  }

  async function load(): Promise<Db> {
    if (db) return db;
    loading ??= (async () => {
      const stored = parse(driver.read(key));
      if (stored) {
        db = stored;
        notify();
      } else {
        commit(await seed());
      }
      return db!;
    })();
    return loading;
  }

  driver.watch?.(key, () => {
    const stored = parse(driver.read(key));
    if (stored) {
      db = stored;
      notify();
    }
  });

  return {
    async read(fn) {
      return fn(await load());
    },
    async write(fn) {
      const draft = structuredClone(await load());
      const result = fn(draft);
      commit(draft);
      return result;
    },
    snapshot: () => db,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async reset() {
      driver.remove(key);
      db = null;
      loading = null;
      await load();
    },
  };
}
