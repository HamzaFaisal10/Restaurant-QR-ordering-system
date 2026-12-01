# TableTap

QR table ordering, pickup ordering and a real-time kitchen display for restaurants and cafes. One Next.js app that serves:

- **Guests** – scan the QR on a table (or open the pickup link), browse the menu, pick options, pay by card or at the counter, then track the order live. Call a waiter or request the bill from the phone. Stamp-card loyalty by mobile number. English + Urdu (right-to-left) menus.
- **Kitchen, bar and floor staff** – PIN sign-in on any tablet. Per-station kitchen display (New → Preparing → Ready), age timers that turn amber then red, sound alerts, all-day counts, recall, and 80mm printable tickets. A floor map shows table status, assistance requests and unpaid bills.
- **Owners** – dashboard, live orders with refunds, menu editor (drag to reorder, inline prices, sold-out toggles, option groups), CSV import, scheduled specials, tables & areas with QR codes and print-ready PDF table cards, station routing, opening hours, ordering status, busy notice, staff PINs and venue settings (currency, tax, service charge, tips, payment methods, languages).

Two sample venues are seeded: **Saffron & Ember** (modern grill, London, GBP) and **Chai Khana Social** (cafe, Karachi, PKR, English + Urdu).

## Stack

| Layer | Choice |
| --- | --- |
| App | Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 |
| Database | Postgres (Neon via Vercel) + Drizzle ORM. Without `DATABASE_URL` it runs on embedded PGlite for local development |
| Auth | Signed JWT cookies (`jose`). Owners/managers use email + password; station tablets use 4-digit PINs |
| Live updates | Polling every 2–3 s (kitchen, floor, tracking, admin orders). No paid realtime service |
| Payments | Built-in card checkout (no card data leaves the browser; only brand + last 4 are sent). Pay at counter / cash / JazzCash-Easypaisa at counter. Swap `src/lib/card.ts` for Stripe Checkout when a venue has live keys |
| QR & print | `qrcode`, `pdf-lib` for A6 table cards, CSS print stylesheet for 80mm tickets |

Everything runs on free tiers; no paid API keys are required.

## Run locally

```bash
pnpm install
pnpm dev            # http://localhost:3000 – uses embedded PGlite in ./.pglite
pnpm db:reset       # rebuild schema + sample data
```

Optional `.env.local` (see `.env.example`):

```
DATABASE_URL=postgres://…      # use Postgres instead of PGlite
AUTH_SECRET=…                  # signs session cookies
CRON_SECRET=…                  # protects /api/cron/reset
```

On first request to an empty database the schema and sample data are created automatically.

## Try it

| Who | How |
| --- | --- |
| Guest | Landing page → scan the QR, or open `/v/saffron-ember/pickup` |
| Card checkout | `4242 4242 4242 4242`, any future date, any CVC. No charge is made |
| Kitchen | `/station` → PIN `1111` (bar `3333`, floor `4444`), or “Continue as kitchen” |
| Owner | `/login` → “Continue as owner”, or `marco@saffronember.co.uk` / `tabletap2026` |
| Karachi owner | `ayesha@chaikhanasocial.pk` / `tabletap2026` |

## Data reset

`vercel.json` schedules `/api/cron/reset` daily (03:17 UTC). It rebuilds the sample venues so every visitor starts clean. Between resets, sample tickets on the kitchen screen keep their ages and order history is topped up so the dashboard always shows today’s trade.

## Project layout

```
src/app/v/[slug]/…         guest menu (table + pickup), loyalty
src/app/o/[id]             order tracking
src/app/station/…          PIN login, kitchen display, floor map, ticket + bill print views
src/app/admin/…            owner admin (server actions in actions.ts)
src/app/api/…              order placement, station + floor APIs, table-card PDFs, cron
src/db/                    Drizzle schema, generated SQL, seed data and generator
src/lib/                   pricing, orders, tracking, station board, auth helpers
```

## Printers and POS

Tickets print from the station tablet’s browser to any 80mm receipt printer. Chrome shows a print dialog per ticket; for silent printing, start Chrome with `--kiosk-printing`. Stations store a printer name, so a local print agent or a POS adapter (Square, Clover, Toast) can be added per station without changing the order flow.

## Credits

Fonts: DM Serif Display, Outfit, JetBrains Mono and Noto Nastaliq Urdu (Google Fonts, Open Font License).
