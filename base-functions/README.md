# Base by PookieTech Functions for Nollywood.top

Deploy these **5 standalone functions** in your Base Dashboard (`Dashboard → Functions`) so your Cloudflare Pages frontend (`https://nollywood-top.pages.dev`) runs completely serverless without a separate Node VPS:

1. **`catalog`** (`base-functions/catalog.js`) → `/fn/<project-slug>/catalog`
2. **`public`** (`base-functions/public.js`) → `/fn/<project-slug>/public`
3. **`admin`** (`base-functions/admin.js`) → `/fn/<project-slug>/admin`
4. **`ai`** (`base-functions/ai.js`) → `/fn/<project-slug>/ai`
5. **`sync`** (`base-functions/sync.js`) → `/fn/<project-slug>/sync`

## 1. Add Secrets in Base Dashboard (`Functions → Secrets`)
- `BASE_API_KEY` (`pkdb_sec_*`)
- `YOUTUBE_API_KEY`
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (`gemini-4-helium`)
- `SESSION_SECRET` (any long random string)
- `SITE_URL` (`https://nollywood-top.pages.dev` or `https://nollywood.top`)

## 2. Connect Cloudflare Pages Frontend
In Cloudflare Pages (`nollywood-top → Settings → Environment variables`), add:
- `VITE_API_BASE` = `https://base.pookietech.com/fn/<your-project-slug>`

Then trigger a redeploy in Cloudflare Pages. Every `/api/*` call from the browser will automatically route to your Base Functions!
