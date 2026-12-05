/**
 * The demo world a first-time visitor lands in: two demo accounts, a dozen past
 * customers, ~45 orders over the last four months (so the admin dashboard has real
 * numbers), and reviews written only by customers who received the product.
 *
 * Deterministic (seeded random) except for dates, which are relative to the first visit
 * so the history always looks recent.
 */
import { defaultExchangeRates, products, shippingZones, variantById, colorByCode } from "@/data";
import type {
  Address,
  Currency,
  Locale,
  Order,
  OrderEvent,
  OrderStatus,
  PaymentMethod,
  Review,
  Variant,
} from "@/domain/types";
import { computeTotals, unitPriceMad, zoneForCountry } from "@/lib/pricing";
import { pick, randomInt, seededRandom } from "@/lib/random";
import { DB_VERSION, type Db, type StoredUser } from "../db";
import { hashPassword } from "../password";
import { reviewCopy } from "./review-copy";

/** Shared password for the demo accounts (shown on the sign-in page; demo data only). */
export const DEMO_PASSWORD = "nour-demo-2026";

export const DEMO_ACCOUNTS = {
  customer: { id: "u_demo_customer", email: "customer@nour.example.com" },
  admin: { id: "u_demo_admin", email: "admin@nour.example.com" },
} as const;

const DAY = 86_400_000;
const FIRST_ORDER_NUMBER = 10001;

type ShippingAddress = Omit<Address, "id" | "label">;
type Persona = { id: string; name: string; locale: Locale; address: ShippingAddress };

const persona = (
  id: string,
  name: string,
  locale: Locale,
  address: Omit<ShippingAddress, "fullName">,
): Persona => ({ id, name, locale, address: { fullName: name, ...address } });

const personas: Persona[] = [
  persona("u_c01", "Yasmine El Idrissi", "fr", {
    phone: "+212 661 234 567",
    line1: "24 Rue Ibnou Mounir, Maârif",
    city: "Casablanca",
    postalCode: "20330",
    country: "MA",
  }),
  persona("u_c02", "Omar Tazi", "ar", {
    phone: "+212 670 112 233",
    line1: "8 Avenue Fal Ould Oumeir, Agdal",
    city: "Rabat",
    postalCode: "10090",
    country: "MA",
  }),
  persona("u_c03", "Ines Chraibi", "fr", {
    phone: "+212 662 457 890",
    line1: "15 Rue de la Liberté, Guéliz",
    city: "Marrakech",
    postalCode: "40000",
    country: "MA",
  }),
  persona("u_c04", "Hamza Berrada", "en", {
    phone: "+212 655 987 654",
    line1: "3 Rue Al Moutanabi",
    city: "Tangier",
    postalCode: "90000",
    country: "MA",
  }),
  persona("u_c05", "Rania Haddad", "ar", {
    phone: "+212 648 129 033",
    line1: "102 Boulevard d'Anfa",
    city: "Casablanca",
    postalCode: "20050",
    country: "MA",
  }),
  persona("u_c06", "Karim Bennani", "fr", {
    phone: "+212 666 304 152",
    line1: "27 Avenue Hassan II, Ville Nouvelle",
    city: "Fès",
    postalCode: "30000",
    country: "MA",
  }),
  persona("u_c07", "Camille Martin", "fr", {
    phone: "+33 6 12 34 56 78",
    line1: "18 rue de Bretagne",
    city: "Paris",
    postalCode: "75003",
    country: "FR",
  }),
  persona("u_c08", "Léa Dubois", "fr", {
    phone: "+33 6 98 76 54 32",
    line1: "5 quai Saint-Vincent",
    city: "Lyon",
    postalCode: "69001",
    country: "FR",
  }),
  persona("u_c09", "Sofia Rossi", "en", {
    phone: "+39 347 123 4567",
    line1: "Via Tortona 31",
    city: "Milan",
    postalCode: "20144",
    country: "IT",
  }),
  persona("u_c10", "Emma Wilson", "en", {
    phone: "+1 718 555 0142",
    line1: "214 Bedford Ave",
    city: "Brooklyn",
    region: "NY",
    postalCode: "11249",
    country: "US",
  }),
  persona("u_c11", "James Carter", "en", {
    phone: "+1 323 555 0187",
    line1: "1450 Sunset Blvd",
    city: "Los Angeles",
    region: "CA",
    postalCode: "90026",
    country: "US",
  }),
  persona("u_c12", "Anna Schmidt", "en", {
    phone: "+49 151 2345 6789",
    line1: "Torstraße 102",
    city: "Berlin",
    postalCode: "10119",
    country: "DE",
  }),
];

const demoCustomer = persona(DEMO_ACCOUNTS.customer.id, "Salma Benali", "en", {
  phone: "+212 661 000 111",
  line1: "41 Rue Mohammed Abdou, Palmier",
  city: "Casablanca",
  postalCode: "20340",
  country: "MA",
});

const currencyFor = (country: string): Currency =>
  country === "MA" ? "MAD" : country === "US" ? "USD" : "EUR";

const emailFor = (name: string) =>
  `${name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, ".")}@example.com`;

function findVariant(slug: string, color: string, size: string): Variant {
  const variant = [...variantById.values()].find(
    (v) => v.productSlug === slug && v.color === color && v.size === size,
  );
  if (!variant) throw new Error(`Seed: no variant ${slug} ${color} ${size}`);
  return variant;
}

// ── Orders ─────────────────────────────────────────────────────────────────

type OrderDraft = {
  persona: Persona;
  at: number;
  method: PaymentMethod;
  status: OrderStatus;
  items: { variant: Variant; quantity: number }[];
};

function events(draft: OrderDraft, now: number): OrderEvent[] {
  const at = (offsetDays: number) =>
    new Date(Math.min(draft.at + offsetDays * DAY, now)).toISOString();
  const first: OrderEvent = { status: draft.method === "card" ? "paid" : "pending", at: at(0) };
  switch (draft.status) {
    case "pending":
    case "paid":
      return [first];
    case "shipped":
      return [first, { status: "shipped", at: at(2) }];
    case "delivered":
      return [
        first,
        { status: "shipped", at: at(2) },
        // Cash on delivery is collected by the courier.
        {
          status: "delivered",
          at: at(5),
          note: draft.method === "cod" ? "COD collected" : undefined,
        },
      ];
    case "cancelled":
      return [first, { status: "cancelled", at: at(1) }];
  }
}

function buildOrder(draft: OrderDraft, number: number, now: number): Order {
  const { persona: p, items } = draft;
  const currency = currencyFor(p.address.country);
  const zone = zoneForCountry(shippingZones, p.address.country);
  const totals = computeTotals({
    lines: items.map(({ variant, quantity }) => ({
      unitPriceMad: unitPriceMad(
        products.find((x) => x.slug === variant.productSlug)!,
        variant,
      ),
      quantity,
    })),
    currency,
    rates: defaultExchangeRates,
    zone,
  });

  return {
    id: `ord_${number}`,
    number: `NR-${number}`,
    userId: p.id,
    email: p.id === demoCustomer.id ? DEMO_ACCOUNTS.customer.email : emailFor(p.name),
    status: draft.status,
    paymentMethod: draft.method,
    card: draft.method === "card" ? { brand: "Visa", last4: "4242" } : null,
    locale: p.locale,
    currency,
    fxRate: totals.fxRate,
    lines: items.map(({ variant, quantity }, i) => {
      const product = products.find((x) => x.slug === variant.productSlug)!;
      const image = product.images.find((img) => img.color === variant.color) ?? product.images[0]!;
      return {
        productSlug: product.slug,
        variantId: variant.id,
        sku: variant.sku,
        name: product.name,
        colorName: colorByCode.get(variant.color)!.name,
        size: variant.size,
        image: image.src,
        unitPrice: totals.unitPrices[i]!,
        quantity,
      };
    }),
    subtotal: totals.subtotal,
    shipping: totals.shipping,
    total: totals.total,
    totalBase: totals.totalBase,
    shippingZone: zone.code,
    address: p.address,
    createdAt: new Date(draft.at).toISOString(),
    events: events(draft, now),
  };
}

function statusFor(ageDays: number, method: PaymentMethod, random: () => number): OrderStatus {
  if (random() < 0.05) return "cancelled";
  if (ageDays > 12) return "delivered";
  if (ageDays > 4) return "shipped";
  return method === "cod" ? "pending" : "paid";
}

function historicalDrafts(now: number, random: () => number): OrderDraft[] {
  const active = products.filter((p) => p.status === "active");
  return Array.from({ length: 42 }, () => {
    const p = pick(random, personas);
    const ageDays = randomInt(random, 0, 119) + random();
    const method: PaymentMethod = p.address.country === "MA" && random() < 0.5 ? "cod" : "card";
    const lineCount = randomInt(random, 1, 3);
    const chosen = new Set<string>();
    const items = Array.from({ length: lineCount }, () => {
      const product = pick(random, active);
      const variant = pick(random, product.variants);
      return { variant, quantity: random() < 0.15 ? 2 : 1 };
    }).filter(({ variant }) => !chosen.has(variant.id) && chosen.add(variant.id));
    return {
      persona: p,
      at: now - ageDays * DAY,
      method,
      status: statusFor(ageDays, method, random),
      items,
    };
  });
}

/** The demo customer's history: one delivered order (one item left to review), one in
 *  transit, one cash-on-delivery order awaiting dispatch. */
function demoDrafts(now: number): OrderDraft[] {
  return [
    {
      persona: demoCustomer,
      at: now - 40 * DAY,
      method: "card",
      status: "delivered",
      items: [
        { variant: findVariant("chunky-rib-sweater", "ecru", "M"), quantity: 1 },
        { variant: findVariant("drawstring-linen-trousers", "sand", "M"), quantity: 1 },
      ],
    },
    {
      persona: demoCustomer,
      at: now - 6 * DAY,
      method: "card",
      status: "shipped",
      items: [{ variant: findVariant("linen-overshirt", "sand", "M"), quantity: 1 }],
    },
    {
      persona: demoCustomer,
      at: now - 1 * DAY,
      method: "cod",
      status: "pending",
      items: [{ variant: findVariant("leather-pouch", "cream", "ONE"), quantity: 1 }],
    },
  ];
}

// ── Reviews ────────────────────────────────────────────────────────────────

function ratingFor(random: () => number): number {
  const x = random();
  return x < 0.55 ? 5 : x < 0.85 ? 4 : x < 0.97 ? 3 : 2;
}

function buildReviews(orders: Order[], now: number, random: () => number): Review[] {
  const reviews: Review[] = [];
  const reviewed = new Set<string>();
  const nameById = new Map([...personas, demoCustomer].map((p) => [p.id, p.name]));

  for (const order of orders) {
    const delivered = order.events.find((e) => e.status === "delivered");
    if (!delivered || !order.userId || order.userId === demoCustomer.id) continue;
    for (const line of order.lines) {
      const key = `${order.userId}:${line.productSlug}`;
      if (reviewed.has(key) || random() > 0.55) continue;
      reviewed.add(key);
      const rating = ratingFor(random);
      const bucket = rating >= 4 ? "high" : rating === 3 ? "mid" : "low";
      const copy = pick(random, reviewCopy[order.locale][bucket]);
      const at = Math.min(Date.parse(delivered.at) + randomInt(random, 2, 12) * DAY, now - DAY);
      reviews.push({
        id: `rev_${reviews.length + 1}`,
        productSlug: line.productSlug,
        userId: order.userId,
        authorName: nameById.get(order.userId) ?? "",
        rating,
        title: copy.title,
        body: copy.body,
        locale: order.locale,
        status: "approved",
        createdAt: new Date(at).toISOString(),
      });
    }
  }

  // The two most recent wait in the admin moderation queue.
  reviews.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  reviews.slice(-2).forEach((r) => (r.status = "pending"));

  // The demo customer has reviewed the trousers, but not the sweater (try it!).
  reviews.push({
    id: `rev_${reviews.length + 1}`,
    productSlug: "drawstring-linen-trousers",
    userId: demoCustomer.id,
    authorName: demoCustomer.name,
    rating: 5,
    title: "My summer uniform",
    body: "Light, soft and the drawstring makes them so easy to wear. Ordering a second colour.",
    locale: "en",
    status: "approved",
    createdAt: new Date(now - 30 * DAY).toISOString(),
  });
  return reviews;
}

// ── Database ───────────────────────────────────────────────────────────────

export async function createSeedDb(now: Date = new Date()): Promise<Db> {
  const t = now.getTime();
  const random = seededRandom("nour-demo");

  const drafts = [...historicalDrafts(t, random), ...demoDrafts(t)].sort((a, b) => a.at - b.at);
  const orders = drafts.map((d, i) => buildOrder(d, FIRST_ORDER_NUMBER + i, t));
  const createdAt = new Date(t - 150 * DAY).toISOString();
  const demoPassword = await hashPassword(DEMO_PASSWORD);

  const users: StoredUser[] = [
    {
      id: DEMO_ACCOUNTS.admin.id,
      email: DEMO_ACCOUNTS.admin.email,
      name: "Nadia Alaoui",
      role: "admin",
      locale: "en",
      createdAt,
      addresses: [],
      defaultAddressId: null,
      password: demoPassword,
    },
    {
      id: demoCustomer.id,
      email: DEMO_ACCOUNTS.customer.email,
      name: demoCustomer.name,
      role: "customer",
      locale: "en",
      createdAt,
      addresses: [{ id: "addr_demo_home", label: "Home", ...demoCustomer.address }],
      defaultAddressId: "addr_demo_home",
      password: demoPassword,
    },
    // Past customers: they exist for orders and reviews but can't sign in.
    ...personas.map<StoredUser>((p) => ({
      id: p.id,
      email: emailFor(p.name),
      name: p.name,
      role: "customer",
      locale: p.locale,
      createdAt,
      addresses: [{ id: `addr_${p.id}`, ...p.address }],
      defaultAddressId: `addr_${p.id}`,
      password: null,
    })),
  ];

  return {
    version: DB_VERSION,
    seededAt: now.toISOString(),
    users,
    sessionUserId: null,
    carts: {},
    wishlists: { [demoCustomer.id]: ["belted-wool-wrap-coat", "leather-shoulder-bag"] },
    orders,
    reviews: buildReviews(orders, t, random),
    stock: Object.fromEntries([...variantById.values()].map((v) => [v.id, v.stock])),
    rates: structuredClone(defaultExchangeRates),
    nextOrderNumber: FIRST_ORDER_NUMBER + orders.length,
    guestOrders: [],
  };
}
