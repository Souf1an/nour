# NOUR — Project plan

> _Modern essentials cut between Casablanca and Paris: linen, wool and light._

A portfolio-grade, trilingual (EN / FR / AR-RTL), multi-currency (MAD / EUR / USD) fashion store.
This document records the agreed plan and the decisions behind it. It is updated as phases land.

**Scope change (Phase 9):** the store now runs on a real database. Phases 2 to 8 were a frontend-only
build whose simulated API lived in the browser (`localStorage`) behind typed service interfaces. Phase 9
implements the same contract on the server against Postgres; the UI barely changed. Payments are still
simulated, by design.

**Privacy (Phase 10):** a privacy page, account deletion, and an hourly clean-up triggered by visits.
Deleting an account erases it, cancels orders that haven't shipped and strips personal details from the
rest. Guests' details are removed after 90 days.

## Decisions

| Topic            | Decision                                                                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Brand            | **NOUR** (نور, "light")                                                                                                                                      |
| Logo             | Crescent of light: a ring with a lit crescent, used as the O of the wordmark and as the favicon                                                              |
| Typography       | Bodoni Moda (display) + Inter Tight (UI/body); Arabic: Amiri (display) + IBM Plex Sans Arabic (UI/body)                                                      |
| Art direction    | Bold editorial: full-bleed photography, oversized didone headlines, asymmetric spreads, one ink band; warm bone/ink/clay palette                             |
| Stack            | Next.js 16 (App Router, Cache Components) · TypeScript strict · Tailwind v4 + shadcn/ui (Base UI) · next-intl · Zod                                          |
| Data layer       | Typed API contract served by one route handler (`POST /api/store`), implemented with **Drizzle on Postgres (Neon)**. Catalogue = static typed data           |
| Persistence      | Postgres. One permanent **live** store, plus one **sandbox** per demo visitor (private copy, deleted after 24 hours), separated by `store_id` on every table |
| Auth             | Own sessions: scrypt passwords, random `httpOnly` cookie tokens stored hashed. One-click demo customer / admin open the visitor's sandbox                    |
| Payments         | Simulated card step accepting Stripe's published test cards (`4242…` succeeds, `4000 0000 0000 0002` declines); cash on delivery                             |
| Base currency    | **MAD**, integer centimes. EUR/USD converted with admin-editable rates + per-currency rounding                                                               |
| Locale           | Detected from the browser (`Accept-Language`), fallback **English**, remembered in the `NEXT_LOCALE` cookie. URLs always prefixed: `/en` `/fr` `/ar`         |
| RTL              | `dir="rtl"` for Arabic; logical Tailwind utilities only (enforced by ESLint)                                                                                 |
| Admin            | Fully translated, under `/[locale]/admin`. The demo admin manages only their sandbox; the owner's account (`pnpm db:make-admin`) manages the live store      |
| Shipping & tax   | Two zones (Morocco, International), flat rate + free-shipping threshold; prices tax-inclusive                                                                |
| Cash on delivery | Morocco + MAD only; order created as `pending` with payment method `cod`                                                                                     |
| Tooling          | pnpm · Vitest (pricing, catalogue queries, services, order lifecycle, stats) · Playwright smoke + axe (WCAG 2.1 AA) · GitHub Actions CI                      |
| Images           | Unsplash (free licence), served from Unsplash's CDN through `next/image`; credits in `docs/IMAGE_CREDITS.md`                                                 |

## Architecture

```
Browser ──► Next.js (Vercel)
             ├─ proxy.ts            locale negotiation
             ├─ Server Components   catalogue pages rendered from static data (SEO, fast, cached)
             ├─ Client              user state through src/services (batched HTTP client)
             └─ /api/store          src/server: validation, sessions, role checks, transactions
                   └─ Postgres      live store + demo sandboxes (src/server/db/schema.ts)
```

- **Service interfaces** (`src/services/contracts.ts`) are shared by the browser client and the server.
- **Catalogue**: products, variants, images, colours, sizes, categories, zones and default rates in `src/data`.
  Live stock and rates are in the database; server-rendered prices read the caller's rates (cached for the live store).
- **Cart**: guest cart tied to an anonymous cookie, merged into the account cart on sign-in; optimistic UI.
- **Orders** snapshot currency, rate, unit prices, names, size/colour and address at purchase time.
- **Stock** rows are locked, checked and decremented in the checkout transaction (card or COD); cancelling restocks.
- **Reviews**: only accounts with a paid/shipped/delivered order containing the product can post; admin moderates.

## Data model (catalogue and domain types; the tables are in `src/server/db/schema.ts`)

```
Category        slug · position · image · name/description {en,fr,ar}
Product         slug · category · basePrice · compareAtPrice? · status · featured · createdAt · copy {en,fr,ar}
Color / Size    code · hex · name {en,fr,ar} / code · position
Variant         id · product · color · size · sku · stock · priceOverride?
ProductImage    product · color? · src · alt {en,fr,ar} · width · height · position
ExchangeRate    currency · rate (per 1 MAD) · rounding
ShippingZone    code · countries[] · rate · freeOver · codEnabled
User            id · email · name · role · locale · addresses[]
Order           number (NR-10001…) · user? · email · status · payment · currency · fxRate · lines[] · totals · address · events[]
Review          product · user · rating · title? · body · status · createdAt
```

## Phases

| #   | Phase                                                                                                                                              | Status |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | Foundation: scaffold, design system, i18n + RTL, header/footer, switchers                                                                          | ✅     |
| 2   | Data layer: remove Supabase, catalogue data (24 products), service interfaces, storage, pricing                                                    | ✅     |
| 3   | Catalogue: home, `/shop`, `/c/[slug]`, PDP, search, URL filters/sort, currency conversion                                                          | ✅     |
| 4   | Cart & demo auth: cart drawer, optimistic updates, sign-in/up, demo accounts, merge on sign-in                                                     | ✅     |
| 5   | Checkout & orders: server-style totals, simulated card payment, COD, confirmation, order history                                                   | ✅     |
| 6   | Wishlist & reviews: verified-buyer reviews, ratings                                                                                                | ✅     |
| 7   | Admin: dashboard, order lifecycle, live stock, review moderation, exchange rates (product copy ships with the catalogue)                           | ✅     |
| 8   | Polish & ship: SEO (canonical, hreflang, sitemap, JSON-LD), info pages, axe a11y pass, Playwright smoke, CI, README (deploy: when a remote exists) | ✅     |
| 9   | Real database: Postgres schema and migrations, server API, sessions, demo sandboxes, rate limits                                                   | ✅     |
