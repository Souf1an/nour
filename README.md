# NOUR

> Modern essentials cut between Casablanca and Paris: linen, wool and light.

**Live demo: [nour-lovat.vercel.app](https://nour-lovat.vercel.app)**

A fictional minimal-luxury fashion store, built as a portfolio project. It is trilingual (English,
French, and Arabic with full right-to-left layout), sells in three currencies (MAD, EUR, USD), and has
card and cash-on-delivery checkout, customer accounts, verified-buyer reviews, a wishlist and a
translated back office.

## How it works, honestly

NOUR is a **frontend build with a simulated API layer**. There is no database, auth service or payment
provider:

- the **catalogue** (24 products, their variants, images and copy in three languages) is static typed
  data, rendered on the server for speed and SEO;
- **accounts, bags, orders, reviews and admin edits** live in your browser (`localStorage`), behind a
  mock API with Zod-validated inputs, typed errors and simulated latency;
- **payments** are simulated and accept only Stripe's published test card numbers.

The UI talks only to typed service interfaces (`src/services/contracts.ts`). A real backend (Supabase,
a REST API…) can replace the mock by implementing those interfaces, without touching a component.
Everything you do stays in your browser; "Reset demo data" in the account or admin settings restores
the original state.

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
  simulated card payment or cash on delivery, and server-style totals recomputed from catalogue prices.
- Order confirmation and history with a status timeline.
- Wishlist, and reviews that only customers who received the product can write (moderated).
- Help pages (shipping, returns, size guide, materials, contact) and the brand story.

**Back office** (`/[locale]/admin`, demo admin only)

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
Tailwind CSS v4 + shadcn/ui (Base UI) · next-intl · Zod · Vitest · Playwright + axe

## Architecture

```
Browser ──► Next.js
             ├─ proxy.ts             locale negotiation
             ├─ Server Components    catalogue, info pages, metadata, JSON-LD (static data)
             └─ Client components    user state via the store (useSyncExternalStore)
                   │
                   ▼
             src/services/contracts.ts   typed API: catalog · auth · cart · wishlist · orders
                   │                     reviews · rates · admin
                   ▼
             src/services/mock/          Zod-validated, simulated latency and errors,
                                         totals recomputed from catalogue prices,
                                         role checks on every admin call
                   ▼
             localStorage "database"     versioned, seeded with 120 days of orders and reviews
```

| Folder         | Contents                                                                 |
| -------------- | ------------------------------------------------------------------------ |
| `src/app`      | Routes (`[locale]/…`), sitemap, robots                                   |
| `src/features` | UI by feature: catalog, cart, checkout, orders, reviews, wishlist, admin |
| `src/services` | API contracts, Zod schemas, the mock implementation and its seed         |
| `src/domain`   | Shared types and the order-status lifecycle                              |
| `src/data`     | The catalogue                                                            |
| `src/content`  | Long-form copy (help pages, story) and the size guide                    |
| `src/lib`      | Pricing, catalogue queries, dashboard statistics, SEO helpers            |
| `src/messages` | UI translations (en, fr, ar)                                             |
| `e2e`          | Playwright smoke and accessibility tests                                 |

More on the decisions behind it in [docs/PLAN.md](docs/PLAN.md).

## Getting started

Requirements: Node.js 20.9+ and pnpm (`npm i -g pnpm`). No API keys or environment variables are
needed.

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

| Script           | Purpose                                                                  |
| ---------------- | ------------------------------------------------------------------------ |
| `pnpm dev`       | Start the dev server                                                     |
| `pnpm build`     | Production build                                                         |
| `pnpm test`      | Unit tests: pricing, catalogue queries, mock API, order lifecycle, stats |
| `pnpm test:e2e`  | Builds, starts on port 3100 and runs the Playwright smoke and axe tests  |
| `pnpm lint`      | ESLint (includes the RTL logical-properties rule)                        |
| `pnpm typecheck` | Generate route types and run `tsc`                                       |
| `pnpm format`    | Prettier (with Tailwind class sorting)                                   |

The end-to-end tests drive your installed Google Chrome. Without Chrome (or on CI), run
`pnpm exec playwright install chromium` once and set `PW_BUNDLED=1`. To test a running server instead,
set `E2E_BASE_URL`, e.g. `E2E_BASE_URL=http://localhost:3000 pnpm test:e2e`.

### Deploying

Any Node host that runs Next.js works; on Vercel, import the repository with the default settings.
Set `NEXT_PUBLIC_SITE_URL` to the public URL so canonical links, Open Graph and the sitemap use it.

## Credits

Photography from [Unsplash](https://unsplash.com) (Unsplash License); photographers are credited in
[docs/IMAGE_CREDITS.md](docs/IMAGE_CREDITS.md). NOUR is a fictional brand: no product is for sale and
no payment is ever taken.
