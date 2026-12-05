# NOUR

> Modern essentials cut between Casablanca and Paris: linen, wool and light.

A fictional minimal-luxury fashion store, built as a portfolio project: trilingual (English, French,
Arabic with full RTL), multi-currency (MAD, EUR, USD), with Stripe and cash-on-delivery checkout
and an admin dashboard.

**Status:** in progress (Phase 1 of 8: foundation). The full README (features, screenshots,
architecture diagram, test cards, demo credentials) comes with the final phase. See
[docs/PLAN.md](docs/PLAN.md) for the plan and design decisions.

## Stack

Next.js 16 (App Router, Cache Components, Server Actions) · TypeScript (strict) · Supabase
(Postgres, Auth, Storage, RLS) · Tailwind CSS v4 + shadcn/ui · next-intl · Stripe · Zod

## Getting started

Requirements: Node.js 20.9+ and pnpm (`npm i -g pnpm`).

```bash
pnpm install
cp .env.example .env.local   # fill in keys as phases require them
pnpm dev                     # http://localhost:3000
```

| Script           | Purpose                                           |
| ---------------- | ------------------------------------------------- |
| `pnpm dev`       | Start the dev server                              |
| `pnpm build`     | Production build                                  |
| `pnpm lint`      | ESLint (includes the RTL logical-properties rule) |
| `pnpm typecheck` | Generate route types and run `tsc`                |
| `pnpm format`    | Prettier (with Tailwind class sorting)            |
