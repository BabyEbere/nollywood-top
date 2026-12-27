# Nollywood.top — Hub & Movie Guide Platform

Single global Nollywood movie discovery hub, cast archive, and editorial plot guide backed by **Base by PookieTech** (`https://base.pookietech.com`), ingesting official YouTube releases via the YouTube Data API v3.

## Architecture
- **Unified Domain Routes**: `/`, `/channel/:slug`, `/movie/:slug`, `/cast/:slug`, `/lists/:slug`, `/search`, `/channels`, `/cast`, `/lists`, and `/ops`.
- **Database Layer (`src/lib/baseClient.js`)**: Uses the official zero-dependency `base-pookietech` SDK (`createClient(process.env.BASE_API_KEY)`) targeting Base's single-endpoint Query API (`POST https://base.pookietech.com/query`) with structured actions (`tables`, `create_table`, `select`, `insert`, `upsert`, `update`, `delete`) and scoped server secret keys (`pkdb_sec_*`). Automatically serves a deterministic seeded preview catalog when `BASE_API_KEY` is unset.
- **Compliance & Editorial Standards**:
  - Official YouTube iframe embeds only (`youtube-nocookie.com/embed/<id>`); no video downloading, proxying, or re-hosting.
  - Every channel hub is explicitly labeled as an unofficial fan guide linking to the official YouTube channel.
  - Every movie guide includes a Plot Synopsis, Cast & Credits table, Ending Explained breakdown, FAQs, and related releases.
- **Self-Hosted / VPS Deployment**: Express (`server.ts`) serves API routes, SSR head metadata/JSON-LD, dynamic split sitemaps, and the compiled Vite frontend on port `3000` behind Nginx or Caddy.

## Environment Setup
Copy `.env.example` to `.env` and populate your credentials:

```bash
cp .env.example .env
```

Required variables:
- `BASE_API_KEY` — Server-only Secret Key (`pkdb_sec_*`) from Base by PookieTech (`https://base.pookietech.com/integrations`). Do not use a Publishable key (`pkdb_pub_*`) on the backend because `create_table` and `delete` require a Secret key.
- `BASE_API_URL` — Optional custom Base endpoint origin (defaults to `https://base.pookietech.com`; the SDK automatically posts to `/query`).
- `YOUTUBE_API_KEY` — YouTube Data API v3 key.
- `SITE_URL` — Public canonical origin (`https://nollywood.top`).
- `CRON_SECRET` — Long random secret authorizing `POST /api/cron/sync`.

## Table Provisioning & Channel Seeding
Base by PookieTech allows creating PostgreSQL tables directly from code via `base-pookietech` (`action: "create_table"`) inside your project's isolated `base_proj_*` schema:

1. Provision the 5 tables (`channels`, `movies`, `cast_members`, `movie_cast`, `sync_runs`):
   ```bash
   npm run init:tables
   ```
   *(A reference SQL schema is also included in `sql/001_init.sql`.)*
2. Seed the seven active channel hubs (idempotently initializes tables if needed):
   ```bash
   npm run seed:channels
   ```

## YouTube Ingestion Pipeline & Cron Schedule
- Run a dry-run validation pass:
  ```bash
  npm run sync:dry-run
  ```
- Run a live idempotent upsert sync:
  ```bash
  npm run sync:youtube
  ```
- Example VPS crontab (runs every 6 hours):
  ```cron
  0 */6 * * * cd /var/www/nollywood.top && /usr/bin/node scripts/sync-youtube.js >> /var/log/nollywood-sync.log 2>&1
  ```
- Or trigger via authenticated webhook:
  ```bash
  curl -X POST https://nollywood.top/api/cron/sync \
    -H "Authorization: Bearer $CRON_SECRET"
  ```

## Monetag Ad-Slot Controls
Placement toggles can be configured via `.env` or tested live on `/ops`:
- `AD_IN_PAGE_PUSH`, `AD_VIGNETTE`, `AD_PUSH_NOTIFICATIONS` (recommended once Monetag zone IDs are assigned).
- `AD_POPUNDER` and `AD_SMARTLINK` remain `false` by default during launch to avoid early popup bounce penalties.

## SEO, Sitemaps & Verification
- Dynamic split sitemaps: `/sitemap.xml`, `/sitemaps/channels.xml`, `/sitemaps/movies.xml`, `/sitemaps/cast.xml`, `/sitemaps/lists.xml`.
- Robots policy: `/robots.txt`.
- Verification commands:
  ```bash
  npm test
  npm run lint
  npm run build
  ```
