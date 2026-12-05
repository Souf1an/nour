# NOUR

> Modern essentials cut between Casablanca and Paris: linen, wool and light.

A fictional minimal-luxury fashion store, built as a portfolio project: trilingual (English, French,
Arabic with full RTL), multi-currency (MAD, EUR, USD), with card and cash-on-delivery checkout, accounts,
reviews and an admin dashboard.

**How it works:** NOUR is a frontend build with a **simulated API layer**. There is no database or
payment provider: the catalogue is static typed data, and accounts, carts, orders, reviews and admin
edits live in your browser (localStorage). The UI talks only to typed service interfaces
(`src/services/contracts.ts`), so a real backend can replace the mock without touching the UI.

**Status:** in progress (Phase 8 of 8: polish, SEO, tests). The full README (features, screenshots,
architecture diagram, test cards, demo credentials) comes with the final phase. See
[docs/PLAN.md](docs/PLAN.md) for the plan and design decisions.

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript (strict) · Tailwind CSS v4 + shadcn/ui ·
next-intl · Zod · Vitest

## Getting started

Requirements: Node.js 20.9+ and pnpm (`npm i -g pnpm`). No API keys needed.

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

| Script           | Purpose                                           |
| ---------------- | ------------------------------------------------- |
| `pnpm dev`       | Start the dev server                              |
| `pnpm build`     | Production build                                  |
| `pnpm test`      | Unit tests (pricing, mock API)                    |
| `pnpm lint`      | ESLint (includes the RTL logical-properties rule) |
| `pnpm typecheck` | Generate route types and run `tsc`                |
| `pnpm format`    | Prettier (with Tailwind class sorting)            |
