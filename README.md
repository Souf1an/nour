# NOUR

> Modern essentials cut between Casablanca and Paris: linen, wool and light.

**Live demo: [nour-lovat.vercel.app](https://nour-lovat.vercel.app)**

A fictional minimal-luxury fashion store, built as a portfolio project. It is trilingual (English,
French, and Arabic with full right-to-left layout), sells in three currencies (MAD, EUR, USD), and has
card and cash-on-delivery checkout, customer accounts, verified-buyer reviews, a wishlist and a
translated back office.

## How it works, honestly

- **Accounts, bags, orders, reviews, stock and exchange rates** live in a Postgres database
  ([Neon](https://neon.com)), behind a typed API with server-side validation, sessions and role checks.
- The **catalogue** (24 products, their variants, images and copy in three languages) is static typed
  data, rendered on the server for speed and SEO.
- **Payments are simulated** and accept only Stripe's published test card numbers. No email is sent.
- **The demo accounts are sandboxed.** Entering one creates a private, pre-filled copy of the store for
  that browser, deleted after 24 hours. The public demo admin therefore never sees, or changes,
  anything belonging to the live store or to another visitor.
- The live store opens with sample reviews; they are fictional, like the brand.

## Try it

| What             | How                                                                                                         |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| Customer account | Sign in → **Demo customer** (Salma: past orders, one item waiting for a review). Or create your own account |
| Back office      | Sign in → **Demo admin** (Nadia), then Account → Open the back office, or go to `/en/admin`                 |
| Card payment     | `4242 4242 4242 4242`, any future date, any CVC. The checkout has a "Fill in a test card" button            |
| Declined payment | `4000 0000 0000 0002`                                                                                       |
| Cash on delivery | Deliver to Morocco and shop in dirhams (MAD)                                                                |
| Arabic / RTL     | Language switcher in the header, or `/ar`                                                                   |
| Currency         | Currency switcher in the header; rates and rounding are editable in admin Settings                          |

Never enter a real card: anything other than a Stripe test number is refused.

## Features

**Storefront**

- Editorial home, `/shop` and category listings with URL-driven filters (category, colour, size, price)
  and sorting, and search.
- Product pages: colour and size selection with live stock, gallery, size guide, related pieces.
- Bag drawer and page with optimistic updates; the guest bag merges into the account on sign-in.
- Checkout with saved addresses, zone-based delivery (Morocco / international, free over a threshold),
  simulated card payment or cash on delivery. The server recomputes totals from catalogue prices and
  takes stock in one transaction, so two shoppers can't buy the same last piece.
- Order confirmation and history with a status timeline.
- Wishlist, and reviews that only customers who received the product can write (moderated).
- Help pages (shipping, returns, size guide, materials, contact) and the brand story.

**Back office** (`/[locale]/admin`, admins only)

- Dashboard: 30-day revenue, orders, average order and customers versus the previous 30 days, a daily
  revenue chart (hover for details, or view it as a table), best sellers and latest orders.
- Orders: filters, search, and status changes along a checked lifecycle
  (pending → paid → shipped → delivered, or cancelled), with notes in the order history. Cancelling
  puts the items back in stock.
- Products & stock: a colour × size stock grid that the shop and checkout use immediately.
- Reviews: approve, reject or unpublish.
- Settings: EUR/USD exchange rates and rounding; server-rendered prices follow them.

Product copy, photography and prices are published with the catalogue and are not editable in the
admin: they are static data rendered at build time.

**Security**

- Passwords hashed with scrypt; session tokens random, `httpOnly` and stored hashed; sign-out ends the
  session on the server.
- Same-origin checks on the API, and rate limits on sign-in, sign-up, checkout and sandbox creation.
- Every query is scoped to the caller's store, and order numbers can't be probed.
- A privacy page says what is stored. Customers can delete their account themselves (past orders are
  kept without personal details), and guests' details are removed after 90 days.

**Quality**

- **i18n:** next-intl, locale detected from the browser and kept in the URL (`/en`, `/fr`, `/ar`).
  Arabic uses `dir="rtl"`, logical CSS only (enforced by an ESLint rule) and Latin digits, as is usual
  in Moroccan e-commerce.
- **Money:** integer centimes in MAD, the base currency; orders snapshot their currency and rate.
- **SEO:** per-page titles and descriptions, canonical and hreflang links, `sitemap.xml`, `robots.txt`,
  JSON-LD (Organization, WebSite with search, Product, BreadcrumbList); personal pages are `noindex`.
- **Accessibility:** semantic landmarks, skip link, labelled controls, focus management in drawers,
  WCAG 2.1 AA checked with axe in the end-to-end suite.
- **Performance:** Next.js Cache Components. Pages prerender a static shell and stream the
  request-dependent parts (currency, account), so navigation is instant.

## Stack

Next.js 16 (App Router, Cache Components, React Compiler) · React 19 · TypeScript (strict) ·
Tailwind CSS v4 + shadcn/ui (Base UI) · Postgres (Neon) + Drizzle ORM · next-intl · Zod ·
Vitest + PGlite · Playwright + axe

## Architecture

```
Browser ──► Next.js
             ├─ proxy.ts             locale negotiation
             ├─ Server Components    catalogue, info pages, metadata, JSON-LD (static data),
             │                       prices at the current exchange rates
             └─ Client components    user state via the store (useSyncExternalStore)
                   │
                   ▼
             src/services/http.ts        batches reads into one request, queues changes
                   │  POST /api/store
                   ▼
             src/server/api.ts           Zod validation, sessions, role checks, transactions
                   │                     (implements src/services/contracts.ts)
                   ▼
             Postgres (Drizzle)          one live store + one sandbox per demo visitor
```

| Folder         | Contents                                                                 |
| -------------- | ------------------------------------------------------------------------ |
| `src/app`      | Routes (`[locale]/…`), sitemap, robots                                   |
| `src/features` | UI by feature: catalog, cart, checkout, orders, reviews, wishlist, admin |
| `src/services` | API contract, Zod schemas and the browser client                         |
| `src/server`   | API implementation, database schema, sessions, sandboxes and their seed  |
| `drizzle`      | SQL migrations                                                           |
| `src/domain`   | Shared types and the order-status lifecycle                              |
| `src/data`     | The catalogue                                                            |
| `src/content`  | Long-form copy (help pages, story) and the size guide                    |
| `src/lib`      | Pricing, catalogue queries, dashboard statistics, SEO helpers            |
| `src/messages` | UI translations (en, fr, ar)                                             |
| `e2e`          | Playwright smoke and accessibility tests                                 |

More on the decisions behind it in [docs/PLAN.md](docs/PLAN.md).

## Getting started

Requirements: Node.js 22+, pnpm (`npm i -g pnpm`) and a Postgres database: a free Neon project, or
`docker run -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=nour -p 5432:5432 postgres:17`.

```bash
pnpm install
cp .env.example .env.local   # then set DATABASE_URL
pnpm db:migrate              # creates the tables and the live store
pnpm dev        # http://localhost:3000
```

| Script                       | Purpose                                                                   |
| ---------------------------- | ------------------------------------------------------------------------- |
| `pnpm dev`                   | Start the dev server                                                      |
| `pnpm build`                 | Production build                                                          |
| `pnpm test`                  | Unit tests: pricing, catalogue queries, API, order lifecycle, stats       |
| `pnpm test:e2e`              | Builds, starts on port 3100 and runs the Playwright smoke and axe tests   |
| `pnpm db:generate`           | Write a SQL migration after editing `src/server/db/schema.ts`             |
| `pnpm db:migrate`            | Apply migrations; adds stock rows for new variants, never overwrites data |
| `pnpm db:make-admin <email>` | Give an existing account access to the live back office                   |
| `pnpm lint`                  | ESLint (includes the RTL logical-properties rule)                         |
| `pnpm typecheck`             | Generate route types and run `tsc`                                        |
| `pnpm format`                | Prettier (with Tailwind class sorting)                                    |

The API tests run the real migrations and queries on an in-process Postgres (PGlite), so they need no
database. The end-to-end tests use the one in `DATABASE_URL`; never point them at production. They drive your installed Google Chrome. Without Chrome (or on CI), run
`pnpm exec playwright install chromium` once and set `PW_BUNDLED=1`. To test a running server instead,
set `E2E_BASE_URL`, e.g. `E2E_BASE_URL=http://localhost:3000 pnpm test:e2e`.

### Deploying

Any Node host that runs Next.js works; on Vercel, import the repository with the default settings.
Set `DATABASE_URL` for production (each deployment applies pending migrations before building), and
`NEXT_PUBLIC_SITE_URL` to the public URL so canonical links, Open Graph and the sitemap use it.

## Credits

Photography from [Unsplash](https://unsplash.com) (Unsplash License); photographers are credited in
[docs/IMAGE_CREDITS.md](docs/IMAGE_CREDITS.md). NOUR is a fictional brand: no product is for sale and
no payment is ever taken.
