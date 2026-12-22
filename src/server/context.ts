/**
 * Who is calling: resolves cookies to a user, a guest and a store. One context lives for one
 * request.
 */
import { and, eq, gt } from "drizzle-orm";
import { createToken, hashToken } from "./auth";
import { guests, sessions, stores, users } from "./db/schema";
import type { Database } from "./db/types";

export const LIVE_STORE = "live";
export const SESSION_COOKIE = "nour_session";
const GUEST_COOKIE = "nour_guest";
const SANDBOX_COOKIE = "nour_sandbox";

const DAY = 86_400;
const SESSION_DAYS = 30;
export const GUEST_DAYS = 90;
export const SANDBOX_DAYS = 1;

export type CookieJar = {
  get(name: string): string | undefined;
  set(name: string, value: string, maxAgeSeconds: number): void;
  delete(name: string): void;
};

export type Caller = typeof users.$inferSelect;

/** The signed-in user behind a session token, or null. */
export async function findSessionUser(
  db: Database,
  token: string | undefined,
  now: Date,
): Promise<Caller | null> {
  if (!token) return null;
  const [row] = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, now)));
  return row?.user ?? null;
}

export function createContext(options: {
  db: Database;
  cookies: CookieJar;
  /** Client address, for rate limiting. */
  ip: string;
  now?: () => Date;
  /** Called after the live store's exchange rates change. */
  onLiveRatesChanged?: () => void;
}) {
  const { db, cookies, ip, now = () => new Date(), onLiveRatesChanged } = options;
  let user: Promise<Caller | null> | undefined;

  const currentUser = () => (user ??= findSessionUser(db, cookies.get(SESSION_COOKIE), now()));

  async function endSession() {
    const token = cookies.get(SESSION_COOKIE);
    if (token) await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
    cookies.delete(SESSION_COOKIE);
    user = undefined;
  }

  return {
    db,
    ip,
    now,
    onLiveRatesChanged,
    currentUser,
    endSession,

    /** The live store, or the demo visitor's own sandbox. */
    storeId: async () => (await currentUser())?.storeId ?? LIVE_STORE,

    /** Always a new token on sign-in, so an old one can't be reused. */
    async startSession(userId: string) {
      await endSession();
      const token = createToken();
      const expiresAt = new Date(now().getTime() + SESSION_DAYS * DAY * 1000);
      await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
      cookies.set(SESSION_COOKIE, token, SESSION_DAYS * DAY);
    },

    /** The guest id of this browser, if it has one. */
    guestId() {
      const token = cookies.get(GUEST_COOKIE);
      return token ? hashToken(token) : null;
    },

    /** The guest id, created on first need. */
    async ensureGuest() {
      let token = cookies.get(GUEST_COOKIE);
      if (!token) {
        token = createToken();
        cookies.set(GUEST_COOKIE, token, GUEST_DAYS * DAY);
      }
      const id = hashToken(token);
      await db.insert(guests).values({ id, createdAt: now() }).onConflictDoNothing();
      return id;
    },

    /** This browser's demo sandbox, if it still exists. */
    async sandboxId() {
      const id = cookies.get(SANDBOX_COOKIE);
      if (!id) return null;
      const [row] = await db
        .select({ id: stores.id })
        .from(stores)
        .where(and(eq(stores.id, id), eq(stores.kind, "sandbox"), gt(stores.expiresAt, now())));
      return row?.id ?? null;
    },
    rememberSandbox: (id: string) => cookies.set(SANDBOX_COOKIE, id, SANDBOX_DAYS * DAY),
    forgetSandbox: () => cookies.delete(SANDBOX_COOKIE),
  };
}

export type Context = ReturnType<typeof createContext>;
