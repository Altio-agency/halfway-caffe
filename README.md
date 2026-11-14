# halfway: cafe website template

Specialty coffee and sandwiches website with order-ahead, pickup time slots, table and event booking, a stamp-card club, roast batches and an admin dashboard. English, French and Arabic (right-to-left).

**No online payment, ever.** Customers order ahead and pay when they collect, or pay cash on delivery. There is no card gateway to configure or secure.

> The photos, menu, names, prices and reviews shipped with this template are demo content. Replace every photo with your own or with a licence you have read (see `CREDITS.md`), and replace the sample reviews with real ones before you launch.

## What is in the box

| Part | Folder | What it is |
|---|---|---|
| Website and admin UI | `apps/web` | Next.js static export. Public site in EN, FR, AR plus the dashboard under `/admin`. |
| API and web server | `apps/api` | Node, Express, Prisma. One process serves the API, the site, `sitemap.xml` and `robots.txt`. |
| Database | `apps/api/prisma` | SQLite by default (zero setup). PostgreSQL or MySQL for production from the same schema file. |

## 1. Set up your details (required)

A production build **stops** until your real business details are set, so a placeholder phone number or domain can never go live.

```bash
cp apps/web/.env.example apps/web/.env.production
```

Edit `apps/web/.env.production`:

| Variable | Example |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://www.your-cafe.com` |
| `NEXT_PUBLIC_WHATSAPP` | `212612345678` (digits only, with country code) |
| `NEXT_PUBLIC_PHONE` | `+212 5 39 12 34 56` |
| `NEXT_PUBLIC_EMAIL` | `hello@your-cafe.com` |

Then edit `apps/web/src/data/config.ts`: name, address, map pin (`geo`), social handles, opening hours, delivery zones, ordering rules.

**Legal pages:** fill the `legal.fields` object in the same file (legal name, registration numbers, addresses, contacts). Have a local professional review the pages, then set `legal.showReviewNotice` to `false`. The legal texts are general templates and are not legal advice.

**Brand colours and fonts:** `apps/web/src/styles/_tokens.scss`. **Logo and favicon:** `apps/web/public/favicon.svg`, then run `npm run icons -w @halfway/web` to rebuild the home-screen icons and the social share image.

## 2. Run it

```bash
npm install
cp apps/api/.env.example apps/api/.env      # set SESSION_SECRET and IP_HASH_SALT to long random values
npm run db:setup                            # creates the database, catalogue, demo activity and staff accounts
ALLOW_PLACEHOLDER_BUILD=1 npm run build     # local preview only; leave the flag out for production
npm run start                               # http://localhost:4000 (site, API and admin on one origin)
```

The first sign-in details are written to `apps/api/.first-login.txt`. Sign in at `/admin/login/`, change the passwords, turn on two-step sign-in under **My account**, then delete that file.

Day-to-day work: `npm run dev:api` and `npm run dev:web` (site on http://localhost:3100, API on 4000). Copy `apps/web/.env.example` to `apps/web/.env.local`.

## 3. Checks

```bash
npm run check        # typecheck, translation keys, customer-text scan, 38 API tests
npm run audit:prod   # known vulnerabilities in production dependencies
```

`npm run leaks -w @halfway/web` fails if demo, agency or placeholder wording reaches the source or the built site.

## 4. Deploy

| Option | Site | Ordering, booking, admin | Notes |
|---|---|---|---|
| **VPS or Node host (recommended)** | yes | yes | Full product. See below. |
| Vercel | yes | yes, with limits | See `docs-vercel-deploy.md`. Free tier is non-commercial. |
| Static host only (shared hosting) | yes | **no** | Menu and pages work. Ordering, slots, booking and admin need the API and show an "offline" message. |

Production steps on a VPS:

1. Use MySQL 8 or PostgreSQL: set `DB_PROVIDER` and `DATABASE_URL`, then `npm run db:push -w @halfway/api`.
2. Set `NODE_ENV=production`, an https `SITE_ORIGIN`, and strong `SESSION_SECRET` (32+ characters) and `IP_HASH_SALT`. The server refuses to start without them.
3. `npm run build`, then `npm run db:seed:catalog` (catalogue and owner account only, no demo orders), then `npm run start` behind HTTPS.
4. Back up the database nightly and keep `apps/api/uploads`.

## 5. Hardening guide (do this before launch)

Application code cannot stop a network-level attack on its own. Put these in front of it:

- **CDN and firewall:** put the domain behind Cloudflare (free plan is fine) or a similar service. Turn on "Under attack" mode if you are ever flooded, and restrict the server to the CDN's IP ranges.
- **Reverse proxy:** nginx or Caddy with HTTPS, `client_max_body_size 1m`, `limit_req` and `limit_conn`. Set `TRUST_PROXY_HOPS` to the number of proxies in front of Node (nginx only: `1`; Cloudflare plus nginx: `2`). A wrong value makes every visitor share one rate-limit bucket.
- **One instance:** rate limits and live order streams are kept in memory. If you run several instances, add a shared store (Redis) first.
- **Admin:** change every seeded password, enable two-step sign-in for the owner, and consider restricting `/admin` by IP at the proxy.
- **Updates:** run `npm run audit:prod` monthly and update dependencies.

What the server already does: argon2id passwords, lockout after 5 wrong attempts, optional TOTP (each code works once), server-side sessions in an httpOnly SameSite cookie, CSRF token plus Origin check on every admin change, roles enforced on the server, activity log, server-side pricing, stock and slot checks, per-IP and per-phone rate limits, a cap on open live connections, request timeouts, schema validation on every input, uploads re-encoded to WebP, CSP and the standard security headers, no stack traces in errors.

Known and accepted: the Content Security Policy allows inline scripts because the static export inlines its bootstrap code. `npm audit` may report issues in Next.js's bundled PostCSS and in the Prisma CLI (build tools that never see user input).

## 6. Packaging for delivery

```bash
npm run package
```

Creates `../halfway-caffe-template/` without secrets, databases, build output, `node_modules` or photo originals. Zip that folder.

## Rules for this project

- Photos: free licence, high quality, WebP only (see `CREDITS.md`). The only PNG files are the home-screen icons, which iOS and Android require.
- Prices are in MAD, VAT included. Nothing is ever charged on the website.
- Keep the demo-photo notice in `CREDITS.md` and tell buyers to replace the photos.
