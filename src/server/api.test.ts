import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { productBySlug } from "@/data";
import type { ServerApi } from "@/services/contracts";
import { isApiError, type ApiErrorCode } from "@/services/errors";
import { createServerApi } from "./api";
import { createContext, type CookieJar } from "./context";
import * as schema from "./db/schema";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "./seed";
import { hourlyCleanUp, deleteExpired, REMOVED_EMAIL } from "./privacy";
import { ensureLiveStore } from "./stores";

// The real migrations and queries, on an in-process Postgres.
const NOW = new Date("2026-12-05T12:00:00Z");
const db = drizzle(new PGlite(), { schema });

function memoryJar(): CookieJar & { values: Map<string, string> } {
  const values = new Map<string, string>();
  return {
    values,
    get: (name) => values.get(name),
    set: (name, value) => void values.set(name, value),
    delete: (name) => void values.delete(name),
  };
}

/** One browser: each call is a request of its own, sharing cookies. */
function browser(jar: CookieJar = memoryJar(), now = NOW): ServerApi {
  const request = () =>
    createServerApi(createContext({ db, cookies: jar, ip: "203.0.113.1", now: () => now }));
  return new Proxy({} as ServerApi, {
    get: (_, group: keyof ServerApi) =>
      new Proxy(
        {},
        {
          get:
            (_, name: string) =>
            (...args: unknown[]) =>
              (request()[group] as Record<string, (...a: unknown[]) => unknown>)[name]!(...args),
        },
      ),
  });
}

let api: ServerApi;
beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }), 60_000);
beforeEach(async () => {
  await db.execute(sql`truncate stores, guests, rate_limits cascade`);
  await ensureLiveStore(db, NOW);
  api = browser();
});

async function expectError(promise: Promise<unknown>, code: ApiErrorCode) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(isApiError(error) && error.code).toBe(code);
  return error as { details?: Record<string, unknown> };
}

/** A variant with plenty of stock. */
function stocked(stock: Record<string, number>, slug: string) {
  const variant = productBySlug.get(slug)!.variants.find((v) => (stock[v.id] ?? 0) >= 3);
  if (!variant) throw new Error(`No stocked variant for ${slug}`);
  return variant;
}

const address = {
  fullName: "Test Buyer",
  phone: "+212 600 000 000",
  line1: "1 Rue de Test",
  city: "Casablanca",
  country: "MA",
};
const card = {
  method: "card" as const,
  name: "Test Buyer",
  number: "4242 4242 4242 4242",
  expiry: "12/30",
  cvc: "123",
};

describe("seed", () => {
  it("creates order history, verified reviews and the demo accounts", async () => {
    await api.auth.signInAsDemo("admin");
    const order = await api.orders.get("NR-10001");
    expect(order.number).toBe("NR-10001");

    const summaries = await api.reviews.summaries();
    const counts = Object.values(summaries).map((s) => s.count);
    expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(10);
    for (const s of Object.values(summaries)) {
      expect(s.average).toBeGreaterThanOrEqual(1);
      expect(s.average).toBeLessThanOrEqual(5);
    }
  });
});

describe("auth", () => {
  it("signs in with the demo password and rejects a wrong one without saying which part", async () => {
    const user = await api.auth.signIn({
      email: DEMO_ACCOUNTS.customer.email,
      password: DEMO_PASSWORD,
    });
    expect(user).toMatchObject({ role: "customer", email: DEMO_ACCOUNTS.customer.email });
    expect(user).not.toHaveProperty("password");
    await api.auth.signOut();
    await expectError(
      api.auth.signIn({ email: DEMO_ACCOUNTS.customer.email, password: "nope" }),
      "unauthorized",
    );
    await expectError(
      api.auth.signIn({ email: "nobody@example.com", password: "nope" }),
      "unauthorized",
    );
  });

  it("signs up new customers and refuses duplicate emails", async () => {
    const user = await api.auth.signUp({
      name: "New Person",
      email: " New@Example.com ",
      password: "long-enough",
      locale: "fr",
    });
    expect(user).toMatchObject({ email: "new@example.com", role: "customer", locale: "fr" });
    expect(await api.auth.session()).toMatchObject({ id: user.id });
    await api.auth.signOut();
    await expectError(
      api.auth.signUp({
        name: "Again",
        email: "new@example.com",
        password: "long-enough",
        locale: "en",
      }),
      "conflict",
    );
  });

  it("validates input", async () => {
    await expectError(
      api.auth.signUp({ name: "X", email: "not-an-email", password: "short", locale: "en" }),
      "validation",
    );
  });
});

describe("cart", () => {
  it("adds, updates and removes lines", async () => {
    const stock = await api.catalog.stock();
    const v = stocked(stock, "chunky-rib-sweater");
    await api.cart.add(v.id);
    expect(await api.cart.add(v.id, 2)).toEqual([{ variantId: v.id, quantity: 3 }]);
    expect(await api.cart.update(v.id, 1)).toEqual([{ variantId: v.id, quantity: 1 }]);
    expect(await api.cart.update(v.id, 0)).toEqual([]);
  });

  it("refuses more than the stock", async () => {
    const soldOut = productBySlug
      .get("teddy-cocoon-coat")!
      .variants.find((v) => v.color === "cream")!;
    const error = await expectError(api.cart.add(soldOut.id), "out_of_stock");
    expect(error.details).toMatchObject({ available: 0 });
  });

  it("merges the guest cart into the account on sign-in", async () => {
    const stock = await api.catalog.stock();
    const v = stocked(stock, "linen-overshirt");
    await api.cart.add(v.id, 2);
    await api.auth.signInAsDemo("customer");
    expect(await api.cart.get()).toEqual([{ variantId: v.id, quantity: 2 }]);
    await api.auth.signOut();
    expect(await api.cart.get()).toEqual([]);
  });
});

describe("checkout", () => {
  it("places a paid card order, recomputing totals and decrementing stock", async () => {
    const stock = await api.catalog.stock();
    const v = stocked(stock, "chunky-rib-sweater"); // 1 290 MAD
    await api.cart.add(v.id, 2);

    const order = await api.orders.place({
      email: "buyer@example.com",
      address,
      currency: "EUR",
      locale: "en",
      payment: card,
    });
    expect(order).toMatchObject({
      status: "paid",
      card: { brand: "Visa", last4: "4242" },
      currency: "EUR",
      subtotal: 2 * 11_900,
      shipping: 0, // 2 580 MAD ≥ 1 000 MAD threshold in Morocco
      total: 23_800,
      totalBase: 258_000,
    });
    expect((await api.catalog.stock())[v.id]).toBe(stock[v.id]! - 2);
    expect(await api.cart.get()).toEqual([]);
    // The guest can see their own confirmation…
    expect((await api.orders.get(order.number)).id).toBe(order.id);
  });

  it("leaves cart and stock untouched when the card is declined", async () => {
    const stock = await api.catalog.stock();
    const v = stocked(stock, "leather-belt");
    await api.cart.add(v.id);
    const error = await expectError(
      api.orders.place({
        email: "buyer@example.com",
        address,
        currency: "MAD",
        locale: "en",
        payment: { ...card, number: "4000 0000 0000 0002" },
      }),
      "payment_declined",
    );
    expect(error.details).toMatchObject({ reason: "card_declined" });
    expect((await api.catalog.stock())[v.id]).toBe(stock[v.id]);
    expect(await api.cart.get()).toHaveLength(1);
  });

  it("refuses real-looking cards that aren't test cards", async () => {
    const stock = await api.catalog.stock();
    await api.cart.add(stocked(stock, "leather-belt").id);
    const error = await expectError(
      api.orders.place({
        email: "b@example.com",
        address,
        currency: "MAD",
        locale: "en",
        payment: { ...card, number: "4111 1111 1111 1111" },
      }),
      "payment_declined",
    );
    expect(error.details).toMatchObject({ reason: "not_a_test_card" });
  });

  it("allows cash on delivery only in Morocco, in dirhams", async () => {
    const stock = await api.catalog.stock();
    await api.cart.add(stocked(stock, "leather-belt").id);
    const cod = { method: "cod" as const };
    await expectError(
      api.orders.place({
        email: "b@example.com",
        address,
        currency: "EUR",
        locale: "en",
        payment: cod,
      }),
      "payment_method_unavailable",
    );
    await expectError(
      api.orders.place({
        email: "b@example.com",
        address: { ...address, country: "FR" },
        currency: "MAD",
        locale: "en",
        payment: cod,
      }),
      "payment_method_unavailable",
    );
    const order = await api.orders.place({
      email: "b@example.com",
      address,
      currency: "MAD",
      locale: "en",
      payment: cod,
    });
    expect(order).toMatchObject({ status: "pending", paymentMethod: "cod", shipping: 3_500 });
  });

  it("refuses an empty cart", async () => {
    await expectError(
      api.orders.place({
        email: "b@example.com",
        address,
        currency: "MAD",
        locale: "en",
        payment: card,
      }),
      "cart_empty",
    );
  });

  it("hides other people's orders", async () => {
    await expectError(api.orders.get("NR-10001"), "not_found");
    await api.auth.signInAsDemo("customer");
    const mine = await api.orders.listMine();
    expect(mine).toHaveLength(3);
    expect(mine.every((o) => o.email === DEMO_ACCOUNTS.customer.email)).toBe(true);
  });
});

describe("reviews", () => {
  it("lets verified buyers review once, pending moderation", async () => {
    expect(await api.reviews.eligibility("chunky-rib-sweater")).toBe("sign_in");
    await api.auth.signInAsDemo("customer");
    expect(await api.reviews.eligibility("belted-wool-wrap-coat")).toBe("not_purchased");
    expect(await api.reviews.eligibility("drawstring-linen-trousers")).toBe("already_reviewed");
    expect(await api.reviews.eligibility("chunky-rib-sweater")).toBe("eligible");

    const review = await api.reviews.submit({
      productSlug: "chunky-rib-sweater",
      rating: 5,
      body: "Warm, soft and beautifully made.",
      locale: "en",
    });
    expect(review.status).toBe("pending");
    expect((await api.reviews.list("chunky-rib-sweater")).some((r) => r.id === review.id)).toBe(
      false,
    );
    expect(await api.reviews.eligibility("chunky-rib-sweater")).toBe("already_reviewed");
    await expectError(
      api.reviews.submit({
        productSlug: "belted-wool-wrap-coat",
        rating: 4,
        body: "Never bought it though.",
        locale: "en",
      }),
      "forbidden",
    );
  });
});

describe("exchange rates", () => {
  it("are admin-only to edit, and change the prices charged", async () => {
    await expectError(
      api.rates.update({ currency: "EUR", rate: 0.1, rounding: 100 }),
      "unauthorized",
    );
    await api.auth.signInAsDemo("customer");
    await expectError(api.rates.update({ currency: "EUR", rate: 0.1, rounding: 100 }), "forbidden");

    await api.auth.signInAsDemo("admin");
    await api.rates.update({ currency: "EUR", rate: 0.1, rounding: 100 });
    const stock = await api.catalog.stock();
    await api.cart.add(stocked(stock, "leather-belt").id); // 490 MAD → 49 EUR at 0.1
    const order = await api.orders.place({
      email: "a@example.com",
      address,
      currency: "EUR",
      locale: "en",
      payment: card,
    });
    expect(order.subtotal).toBe(4_900);
  });
});

describe("demo sandboxes", () => {
  it("are private to each visitor and never touch the live store", async () => {
    const variant = productBySlug.get("leather-belt")!.variants[0]!;
    const liveStock = (await browser().catalog.stock())[variant.id];

    await api.auth.signInAsDemo("admin");
    await api.admin.setStock(variant.id, 77);
    await api.rates.update({ currency: "EUR", rate: 0.5, rounding: 100 });

    const other = browser();
    expect((await other.catalog.stock())[variant.id]).toBe(liveStock);
    expect((await other.rates.list()).find((r) => r.currency === "EUR")!.rate).not.toBe(0.5);
    await other.auth.signInAsDemo("admin");
    expect((await other.catalog.stock())[variant.id]).toBe(liveStock);
  });

  it("hide live customers and orders from the demo admin", async () => {
    const shopper = browser();
    await shopper.auth.signUp({
      name: "Real Person",
      email: "real@example.com",
      password: "long-enough",
      locale: "en",
    });
    const variant = stocked(await shopper.catalog.stock(), "leather-belt");
    await shopper.cart.add(variant.id);
    const order = await shopper.orders.place({
      email: "real@example.com",
      address,
      currency: "MAD",
      locale: "en",
      payment: card,
    });

    await api.auth.signInAsDemo("admin");
    expect((await api.admin.orders()).some((o) => o.id === order.id)).toBe(false);
    expect((await api.admin.customers()).some((c) => c.email === "real@example.com")).toBe(false);
  });

  it("are shared by both demo accounts of a visitor, and can be reset", async () => {
    await api.auth.signInAsDemo("customer");
    const variant = stocked(await api.catalog.stock(), "leather-belt");
    await api.cart.add(variant.id);
    const order = await api.orders.place({
      email: "a@example.com",
      address,
      currency: "MAD",
      locale: "en",
      payment: card,
    });
    await api.auth.signInAsDemo("admin");
    expect((await api.admin.orders())[0]!.id).toBe(order.id);

    await api.demo.reset();
    expect(await api.auth.session()).toBeNull();
    await api.auth.signInAsDemo("admin");
    expect((await api.admin.orders()).some((o) => o.id === order.id)).toBe(false);
  });

  it("expire, and are then deleted", async () => {
    const jar = memoryJar();
    await browser(jar).auth.signInAsDemo("customer");
    const later = new Date(NOW.getTime() + 25 * 3_600_000);
    await deleteExpired(db, later);
    expect(await browser(jar, later).auth.session()).toBeNull();
    expect((await db.select().from(schema.stores)).map((store) => store.id)).toEqual(["live"]);
  });

  it("can't be reset from a live account", async () => {
    await api.auth.signUp({
      name: "Real Person",
      email: "real@example.com",
      password: "long-enough",
      locale: "en",
    });
    await expectError(api.demo.reset(), "forbidden");
  });
});

describe("personal data", () => {
  const person = {
    name: "Real Person",
    email: "real@example.com",
    password: "long-enough",
    locale: "en" as const,
  };
  const checkout = {
    email: person.email,
    address,
    currency: "MAD" as const,
    locale: "en" as const,
    payment: card,
  };

  it("deletes an account and everything personal in it", async () => {
    await api.auth.signUp(person);
    await api.auth.saveAddress(address);
    await api.wishlist.toggle("leather-belt");
    const before = await api.catalog.stock();
    const variant = stocked(before, "leather-belt");
    await api.cart.add(variant.id);
    const open = await api.orders.place(checkout);
    await api.reviews.submit({
      productSlug: "leather-belt",
      rating: 5,
      body: "A belt I wear every single day.",
      locale: "en",
    });
    await api.cart.add(variant.id);

    await expectError(api.auth.deleteAccount("wrong-password"), "unauthorized");
    expect(await api.auth.session()).not.toBeNull();

    await api.auth.deleteAccount(person.password);
    expect(await api.auth.session()).toBeNull();
    for (const table of [
      schema.users,
      schema.addresses,
      schema.sessions,
      schema.wishlistItems,
      schema.carts,
    ]) {
      expect(await db.select().from(table)).toEqual([]);
    }
    // The unshipped order is cancelled and restocked, and kept without its buyer.
    const [order] = await db.select().from(schema.orders);
    expect(order).toMatchObject({
      number: open.number,
      status: "cancelled",
      total: open.total,
      userId: null,
      email: REMOVED_EMAIL,
      card: { brand: "Visa", last4: "••••" },
    });
    expect(order!.address.country).toBe("MA");
    expect(JSON.stringify(order)).not.toMatch(/Test Buyer|Rue de Test|600 000/);
    expect((await api.catalog.stock())[variant.id]).toBe(before[variant.id]);
    const reviews = await db.select().from(schema.reviews);
    expect(reviews.some((r) => r.authorName === person.name)).toBe(false);
    // The email is free again.
    await api.auth.signUp(person);
  });

  it("protects admins and demo accounts from deletion", async () => {
    await api.auth.signInAsDemo("customer");
    await expectError(api.auth.deleteAccount(DEMO_PASSWORD), "forbidden");
    const owner = browser();
    await owner.auth.signUp(person);
    await db.update(schema.users).set({ role: "admin" });
    await expectError(owner.auth.deleteAccount(person.password), "forbidden");
  });

  it("removes guests' details after 90 days, but not customers'", async () => {
    const customer = browser();
    await customer.auth.signUp(person);
    const variant = stocked(await api.catalog.stock(), "chunky-rib-sweater");
    for (const buyer of [api, customer]) {
      await buyer.cart.add(variant.id);
      await buyer.orders.place(checkout);
    }
    const emails = async () => new Set((await db.select().from(schema.orders)).map((o) => o.email));

    await deleteExpired(db, new Date(NOW.getTime() + 89 * 86_400_000));
    expect(await emails()).toEqual(new Set([person.email]));
    await hourlyCleanUp(db, new Date(NOW.getTime() + 91 * 86_400_000));
    expect(await emails()).toEqual(new Set([person.email, REMOVED_EMAIL]));
    expect(await db.select().from(schema.guests)).toEqual([]);
  });
});

describe("security", () => {
  it("stores neither passwords nor session tokens in the clear", async () => {
    const jar = memoryJar();
    await browser(jar).auth.signUp({
      name: "New Person",
      email: "new@example.com",
      password: "long-enough",
      locale: "en",
    });
    const [user] = await db.select().from(schema.users);
    expect(user!.passwordHash).toMatch(/^scrypt\$/);
    expect(user!.passwordHash).not.toContain("long-enough");
    const [session] = await db.select().from(schema.sessions);
    expect([...jar.values.values()]).not.toContain(session!.id);
  });

  it("limits repeated password guesses", async () => {
    const guess = () => api.auth.signIn({ email: "someone@example.com", password: "nope" });
    for (let i = 0; i < 10; i++) await expectError(guess(), "unauthorized");
    await expectError(guess(), "rate_limited");
  });

  it("ends the session on the server at sign-out", async () => {
    const jar = memoryJar();
    await browser(jar).auth.signInAsDemo("customer");
    const stolen = memoryJar();
    for (const [name, value] of jar.values) stolen.values.set(name, value);
    await browser(jar).auth.signOut();
    expect(await browser(stolen).auth.session()).toBeNull();
  });

  it("keeps guests out of each other's orders", async () => {
    const variant = stocked(await api.catalog.stock(), "leather-belt");
    await api.cart.add(variant.id);
    const order = await api.orders.place({
      email: "a@example.com",
      address,
      currency: "MAD",
      locale: "en",
      payment: card,
    });
    expect((await api.orders.get(order.number)).id).toBe(order.id);
    await expectError(browser().orders.get(order.number), "not_found");
  });
});

describe("admin", () => {
  it("is admin-only", async () => {
    await expectError(api.admin.orders(), "unauthorized");
    await api.auth.signInAsDemo("customer");
    await expectError(api.admin.orders(), "forbidden");
    await expectError(api.admin.setStock("x", 1), "forbidden");
  });

  it("moves orders along their lifecycle and restocks on cancel", async () => {
    await api.auth.signInAsDemo("customer");
    const stock = await api.catalog.stock();
    const variant = stocked(stock, "leather-belt");
    await api.cart.add(variant.id, 2);
    const order = await api.orders.place({
      email: "a@example.com",
      address,
      currency: "MAD",
      locale: "en",
      payment: { method: "cod" },
    });
    expect((await api.catalog.stock())[variant.id]).toBe(stock[variant.id]! - 2);

    await api.auth.signInAsDemo("admin");
    // Delivered straight from pending isn't a valid transition.
    await expectError(api.admin.setOrderStatus(order.number, "delivered"), "conflict");

    const cancelled = await api.admin.setOrderStatus(order.number, "cancelled", "Customer request");
    expect(cancelled.status).toBe("cancelled");
    expect(cancelled.events.at(-1)).toMatchObject({
      status: "cancelled",
      note: "Customer request",
    });
    expect((await api.catalog.stock())[variant.id]).toBe(stock[variant.id]);
    // Final state.
    await expectError(api.admin.setOrderStatus(order.number, "paid"), "conflict");
  });

  it("sets stock and moderates reviews", async () => {
    await api.auth.signInAsDemo("admin");
    const variant = productBySlug.get("leather-belt")!.variants[0]!;
    await api.admin.setStock(variant.id, 42);
    expect((await api.catalog.stock())[variant.id]).toBe(42);
    await expectError(api.admin.setStock(variant.id, -1), "validation");

    const pending = (await api.admin.reviews()).find((r) => r.status === "pending")!;
    const before = (await api.reviews.list(pending.productSlug)).length;
    await api.admin.moderateReview(pending.id, "approved");
    expect(await api.reviews.list(pending.productSlug)).toHaveLength(before + 1);
  });
});
