# halfway

Specialty coffee and sandwiches, Tangier. A concept case study and resellable website template by Altio (fictional brand).

**No online payment, ever.** Customers order ahead and pay when they collect, or pay cash on delivery.

Full project documentation: `../Docs/index.html`.

## What is in this repo

| Part | Folder | What it is |
|---|---|---|
| Website + admin UI | `apps/web` | Next.js static export. Public site in EN, FR and AR (RTL), plus the admin dashboard under `/admin`. |
| API + web server | `apps/api` | Node, Express, Prisma. One process serves the API, the static site, `sitemap.xml` and `robots.txt`. |
| Database | `apps/api/prisma` | SQLite by default (zero setup). MySQL for production from the same schema file. |

## Run it locally

```bash
npm install
cp apps/api/.env.example apps/api/.env        # then set SESSION_SECRET and IP_HASH_SALT to long random values
npm run db:setup                              # creates the database, the full catalogue, demo activity and the staff accounts
npm run build                                 # builds the static site into apps/web/out
npm run start                                 # http://localhost:4000  (site, API and admin on one origin)
```

The first sign-in details are written to `apps/api/.first-login.txt` by the seed. Sign in at `/admin/login/`, change the passwords, turn on two-step sign-in under **My account**, then delete that file.

For day-to-day work run `npm run dev:api` and `npm run dev:web` (site on http://localhost:3100, API on 4000). Copy `apps/web/.env.example` to `apps/web/.env.local` so the site knows where the API is.

## Checks

```bash
npm run check      # typecheck both apps, verify every translation key, run the 38 API tests
```

The tests start the real app against a throw-away SQLite file. They cover pricing on the server, slot and stock races, the kitchen status flow, stamps, no-show blocking, sign-in lockout, two-step sign-in, CSRF, roles, uploads, privacy requests, SEO files, security headers and rate limits.

## Production (a Node host or VPS)

1. Use **MySQL 8**: set `DB_PROVIDER=mysql` and `DATABASE_URL=mysql://user:password@host:3306/halfway`, then `npm run db:push -w @halfway/api`.
2. Set `NODE_ENV=production`, a real `SITE_ORIGIN` (https), and strong `SESSION_SECRET` and `IP_HASH_SALT`. The server refuses to start in production without them.
3. `npm run build`, then `npm run db:seed:catalog` (catalogue and the owner account only, no demo orders), then `npm run start` behind HTTPS (nginx, Caddy or the host's proxy). Cookies are `Secure` in production.
4. Back up the database nightly and keep `apps/api/uploads` (photos uploaded in the admin).
5. A static-only host (for example Hostinger Premium) cannot run the API. Use a Node-capable plan or a VPS.

The MySQL variant of the schema is validated with `prisma validate`, but the automated tests run on SQLite. Run `npm run check` against a staging MySQL once before going live.

## Security summary

- Admin sign-in: argon2id passwords, 5 wrong attempts lock the account for 15 minutes, optional TOTP two-step sign-in, server-side sessions in an httpOnly SameSite cookie, CSRF token plus Origin check on every change, roles (owner, manager, barista, server) enforced on the server, activity log.
- Public API: every price, option, stock level and time slot is checked on the server; slot capacity and stock are taken atomically; unguessable order links; honeypot, per-IP rate limits and a per-phone limit on open orders; no-show blocking.
- Privacy: no card data ever, consent log, data requests with export and delete (anonymises orders but keeps totals).
- Headers: CSP (self only), frame-ancestors none, nosniff, referrer policy, permissions policy, HSTS in production. The CSP allows inline scripts because the static export inlines its bootstrap code.
- Known and accepted: `npm audit` reports issues in Next.js's bundled PostCSS and in the Prisma CLI (build tools, never run on user input). They clear with the move to Next 16.

## SEO summary

Per-page titles and descriptions, canonical and `hreflang` alternates (EN, FR, AR, x-default), Open Graph images, JSON-LD (`CafeOrCoffeeShop` with opening hours, `Product`, `Event`, `Article`, `FAQPage`), a sitemap generated from the database (new beans, events and posts appear automatically), `robots.txt`, noindex on the admin and order pages, preloaded hero image, responsive WebP images with width and height set, and Lighthouse-friendly JavaScript budgets.

## Rules for this project

- Photos: free licence, high quality, WebP only (see `CREDITS.md`). No GIF or video hero.
- Legal pages are template text with [brackets]. Not legal advice. The owner must have them reviewed.
- Prices are MAD, VAT included. Nothing is ever charged on the website.
