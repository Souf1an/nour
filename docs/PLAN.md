# NOUR — Project plan

> _Modern essentials cut between Casablanca and Paris: linen, wool and light._

A portfolio-grade, trilingual (EN / FR / AR-RTL), multi-currency (MAD / EUR / USD) fashion store.
This document records the agreed plan and the decisions behind it. It is updated as phases land.

## Decisions

| Topic            | Decision                                                                                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Brand            | **NOUR** (نور, "light")                                                                                                                                                 |
| Logo             | Crescent of light: a ring with a lit crescent, used as the O of the wordmark and as the favicon                                                                         |
| Typography       | Bodoni Moda (display) + Inter Tight (UI/body); Arabic: Amiri (display) + IBM Plex Sans Arabic (UI/body)                                                                 |
| Art direction    | Bold editorial: full-bleed photography, oversized didone headlines, asymmetric spreads, one ink band; warm bone/ink/clay palette                                        |
| Stack            | Next.js 16 (App Router, Cache Components, Server Actions) · TypeScript strict · Supabase · Tailwind v4 + shadcn/ui (Base UI) · next-intl · Stripe Checkout (test) · Zod |
| Base currency    | **MAD**, stored as integer centimes. EUR/USD converted with admin-editable rates + per-currency rounding                                                                |
| Locale           | Detected from the browser (`Accept-Language`), fallback **English**, choice remembered in the `NEXT_LOCALE` cookie. URLs always prefixed: `/en`, `/fr`, `/ar`           |
| RTL              | `dir="rtl"` for Arabic; logical Tailwind utilities only (enforced by ESLint)                                                                                            |
| Admin            | Fully translated, under `/[locale]/admin`                                                                                                                               |
| Shipping & tax   | Two zones (Morocco, International), flat rate + free-shipping threshold; prices tax-inclusive                                                                           |
| Cash on delivery | Morocco + MAD only; order created as `pending` with `payment_method = cod`                                                                                              |
| Supabase         | Hosted project; migrations versioned in the repo via the Supabase CLI                                                                                                   |
| Tooling          | pnpm · Vitest (pure logic) · one Playwright checkout smoke test                                                                                                         |
| Emails           | Supabase Auth emails only in v1                                                                                                                                         |
| Images           | Unsplash/Pexels (free licence), copied into Supabase Storage by the seed                                                                                                |

### Stripe & currencies

EUR and USD are fully supported. MAD is a supported presentment currency (2 decimals), so test-mode
Checkout works end to end with an EU/US Stripe account. Production caveat: Stripe accounts cannot be
opened in Morocco; a real Moroccan merchant would use a local gateway (e.g. CMI) or a foreign entity.
A `stripe_charge_currency` per currency provides a fallback (charge in EUR) should a currency ever be
unavailable. To re-verify against Stripe's live docs at the start of Phase 5.

## Architecture

```
Browser ──► Next.js (Vercel)
             ├─ proxy.ts           locale negotiation + Supabase session refresh (Phase 4)
             ├─ Server Components  catalog reads via Supabase (publishable key, RLS)
             │     static shell prerendered; cookie-dependent UI streams behind <Suspense>
             ├─ Server Actions     cart, checkout, account, admin mutations
             │     └─ Zod on every input; prices ALWAYS recomputed from the DB
             ├─ /api/stripe/webhook  signature-verified, idempotent
             └─ secret-key client (server-only) for orders / stock / guest checkout
Supabase: Postgres + RLS · Auth · Storage (product-images bucket)
Stripe:   Checkout Session (test) ──webhook──► mark paid + decrement stock
```

- **Guest cart** in a signed httpOnly cookie; logged-in cart in `cart_items`; merged on login; optimistic UI.
- **Orders** written only server-side (secret key). Customers can read their own orders.
- **Snapshots**: orders store currency, rate, unit prices, names, size/colour and address at purchase time.
- **Stock**: validated at checkout; atomically decremented in the webhook (`stock >= n` guard);
  COD decrements on creation; cancellation restocks; an oversell is flagged for the admin.
- **Translations**: `*_translations` tables for products/categories (searchable, SEO);
  `jsonb {en,fr,ar}` for small labels (colour names, image alt text).

## Database schema

```
profiles          id(=auth.users) · full_name · phone · role('customer'|'admin') · locale
addresses         id · user_id · label · full_name · phone · line1 · line2 · city · region · postal_code · country · is_default
categories        id · slug · position · image_path
category_translations   category_id · locale · name · description
products          id · slug · category_id · base_price · compare_at_price · status · featured · created_at
product_translations    product_id · locale · name · description · details · seo_title · seo_description
colors            id · code · hex · name jsonb
sizes             code · position
product_variants  id · product_id · color_id · size · sku · stock · price_override
product_images    id · product_id · color_id? · storage_path · alt jsonb · position
exchange_rates    currency · rate · rounding · stripe_charge_currency · updated_at · updated_by
shipping_zones    id · code · countries[] · rate · free_over · cod_enabled
cart_items        user_id · variant_id · quantity
wishlist_items    user_id · product_id · created_at
orders            id · number · user_id? · email · status · payment_method · currency · fx_rate · subtotal · shipping · total · total_base · shipping_address · locale · stripe_* · flagged · timestamps
order_items       order_id · variant_id · product_id · name · color · size · unit_price · quantity
order_events      order_id · status · actor_id · note · created_at
reviews           id · product_id · user_id · rating · body · status · created_at
stripe_events     id · processed_at
functions/views   is_admin() · has_purchased() · decrement_stock() · product_rating_summary
```

RLS on every table: public reads of active catalog data; owner-only access to personal data;
verified-buyer check on review inserts; full access for admins via `is_admin()`; `role` is never
user-editable.

## Phases

| #   | Phase                                                                                            | Status |
| --- | ------------------------------------------------------------------------------------------------ | ------ |
| 1   | Foundation: scaffold, design system, i18n + RTL, header/footer, switchers, Supabase clients, env | ✅     |
| 2   | Database & seed: migrations, RLS, types, 24 products, images, rates, zones, demo users           |        |
| 3   | Catalog: home, `/shop`, `/c/[slug]`, PDP, search, URL filters/sort, currency conversion          |        |
| 4   | Cart & auth: cookie cart, drawer, optimistic updates, Supabase Auth, merge on login, addresses   |        |
| 5   | Checkout & payments: server totals, COD, Stripe Checkout + webhook, order history                |        |
| 6   | Wishlist & reviews: verified-buyer reviews, ratings                                              |        |
| 7   | Admin: stats, products CRUD, orders, stock, reviews, exchange rates                              |        |
| 8   | Polish & ship: SEO, a11y pass, info pages, tests, README, Vercel deploy                          |        |
