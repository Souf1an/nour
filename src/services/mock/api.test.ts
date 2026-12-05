import { beforeEach, describe, expect, it } from "vitest";
import { productBySlug } from "@/data";
import type { Api } from "../contracts";
import { isApiError, type ApiErrorCode } from "../errors";
import { memoryDriver } from "../storage";
import { createMockApi } from "./api";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "./seed";

const NOW = new Date("2026-12-05T12:00:00Z");

let api: Api;
beforeEach(() => {
  api = createMockApi({ driver: memoryDriver(), latency: [0, 0], now: () => NOW });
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
    expect(mine.every((o) => o.userId === DEMO_ACCOUNTS.customer.id)).toBe(true);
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

describe("persistence", () => {
  it("survives a reload and can be reset", async () => {
    const driver = memoryDriver();
    const first = createMockApi({ driver, latency: [0, 0], now: () => NOW });
    await first.auth.signInAsDemo("customer");

    const reloaded = createMockApi({ driver, latency: [0, 0], now: () => NOW });
    expect(await reloaded.auth.session()).toMatchObject({ id: DEMO_ACCOUNTS.customer.id });

    await reloaded.resetDemo();
    expect(await reloaded.auth.session()).toBeNull();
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
