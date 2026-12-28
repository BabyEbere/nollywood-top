// Cloudflare Pages Function catch-all for /api/*
// Runs on Cloudflare's edge (zero CORS issues) and persists all data to Base by PookieTech.

interface Env {
  BASE_API_URL?: string;
  BASE_API_KEY?: string;
  YOUTUBE_API_KEY?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  SESSION_SECRET?: string;
  SITE_URL?: string;
  ADMIN_PASSCODE?: string;
  YOUTUBE_SYNC_SINCE?: string;
  AD_IN_PAGE_PUSH?: string;
  AD_VIGNETTE?: string;
  AD_PUSH_NOTIFICATIONS?: string;
  MONETAG_IN_PAGE_ZONE?: string;
  MONETAG_VIGNETTE_ZONE?: string;
  MONETAG_PUSH_ZONE?: string;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function baseQuery(env: Env, payload: Record<string, unknown>): Promise<any[]> {
  const baseUrl = (env.BASE_API_URL || 'https://base.pookietech.com').replace(/\/+$/, '');
  const apiKey = (env.BASE_API_KEY || '').trim();
  if (!apiKey) throw new Error('BASE_API_KEY is not configured in Cloudflare Pages.');
  const res = await fetch(`${baseUrl}/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });
  const body: any = await res.json().catch(() => ({}));
  if (!res.ok || body?.error) {
    throw new Error(body?.error?.message || `Base query error (${res.status})`);
  }
  return Array.isArray(body?.data) ? body.data : [];
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function signToken(payload: Record<string, unknown>, secret: string): Promise<string> {
  const encoded = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const sig = await sha256Hex(`${encoded}.${secret}`);
  return `${encoded}.${sig}`;
}

async function verifyToken(token: string, secret: string): Promise<Record<string, any> | null> {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const expected = await sha256Hex(`${parts[0]}.${secret}`);
  if (parts[1] !== expected) return null;
  try {
    const parsed = JSON.parse(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
    if (!parsed?.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getSecret(env: Env): string {
  return (env.SESSION_SECRET || env.BASE_API_KEY || 'nollywood-cf-secret').trim();
}

function hydrateMovie(movie: any, channelMap: Map<string, any>, castLinks: any[], castMap: Map<string, any>) {
  const ch = channelMap.get(String(movie.channel_id)) || {};
  let pseo: Record<string, any> = {};
  try {
    pseo = movie.pseo_json ? JSON.parse(movie.pseo_json) : {};
  } catch {
    pseo = {};
  }
  const credits = castLinks
    .filter((mc) => String(mc.movie_id) === String(movie.id))
    .sort((a, b) => Number(a.credit_order || 1) - Number(b.credit_order || 1))
    .map((mc) => {
      const person = castMap.get(String(mc.cast_member_id)) || {};
      return {
        id: person.id || mc.cast_member_id,
        slug: person.slug || '',
        name: person.name || '',
        avatar_url: person.avatar_url || '',
        character_name: mc.character_name || 'Credited Cast',
        credit_order: mc.credit_order || 1,
      };
    })
    .filter((c) => c.slug);

  return {
    ...movie,
    channel_name: ch.name || 'Nollywood Channel',
    channel_slug: ch.slug || '',
    channel_handle: ch.handle || '',
    youtube_channel_id: ch.youtube_channel_id || '',
    cast: credits,
    pseo,
  };
}

function detectBot(userAgent: string): string | null {
  const ua = userAgent.toLowerCase();
  const bots: Array<[string, string]> = [
    ['googlebot', 'Googlebot'],
    ['bingbot', 'Bingbot'],
    ['yandexbot', 'YandexBot'],
    ['duckduckbot', 'DuckDuckBot'],
    ['baiduspider', 'Baiduspider'],
    ['slurp', 'Yahoo Slurp'],
    ['gptbot', 'GPTBot'],
    ['claudebot', 'ClaudeBot'],
    ['perplexitybot', 'PerplexityBot'],
    ['applebot', 'Applebot'],
    ['facebookexternalhit', 'FacebookBot'],
    ['twitterbot', 'Twitterbot'],
    ['bytespider', 'Bytespider'],
    ['ahrefsbot', 'AhrefsBot'],
    ['semrushbot', 'SemrushBot'],
  ];
  for (const [needle, label] of bots) {
    if (ua.includes(needle)) return label;
  }
  if (/(bot|crawler|spider|headless)/i.test(ua)) return 'Other Crawler';
  return null;
}

function countryFlag(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return '🌐';
  return String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)));
}

function parseDuration(iso: string): number {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(String(iso || ''));
  return m ? Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0) : 0;
}

async function fetchWikipediaSummary(title: string): Promise<string> {
  if (!title) return '';
  try {
    const res = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&titles=${encodeURIComponent(title)}&format=json`
    );
    if (!res.ok) return '';
    const data: any = await res.json();
    const firstPage: any = Object.values(data?.query?.pages || {})[0];
    return firstPage?.extract ? String(firstPage.extract).slice(0, 2800) : '';
  } catch {
    return '';
  }
}

export async function onRequest(context: { request: Request; env: Env; params: { path?: string[] | string } }): Promise<Response> {
  const { request, env, params } = context;
  const url = new URL(request.url);
  const rawPath = Array.isArray(params.path) ? params.path.join('/') : String(params.path || '');
  const route = rawPath.replace(/^\/+|\/+$/g, '');

  try {
    // 1. Public ad-config
    if (route === 'ad-config' && request.method === 'GET') {
      const settings = await baseQuery(env, {
        table: 'admin_settings',
        action: 'select',
        filters: [{ field: 'setting_key', op: 'eq', value: 'monetag_ad_config' }],
        limit: 1,
      }).catch(() => []);
      let saved: any = {};
      try {
        if (settings?.[0]?.setting_value) saved = JSON.parse(settings[0].setting_value);
      } catch {}
      return json({
        slots: {
          inPagePush: { key: 'inPagePush', label: 'In-Page Push', enabled: saved?.inPagePush?.enabled ?? env.AD_IN_PAGE_PUSH === 'true', zoneId: saved?.inPagePush?.zoneId || env.MONETAG_IN_PAGE_ZONE || '' },
          vignette: { key: 'vignette', label: 'Vignette Banner', enabled: saved?.vignette?.enabled ?? env.AD_VIGNETTE === 'true', zoneId: saved?.vignette?.zoneId || env.MONETAG_VIGNETTE_ZONE || '' },
          pushNotifications: { key: 'pushNotifications', label: 'Push Notifications', enabled: saved?.pushNotifications?.enabled ?? env.AD_PUSH_NOTIFICATIONS === 'true', zoneId: saved?.pushNotifications?.zoneId || env.MONETAG_PUSH_ZONE || '' },
          popunder: { key: 'popunder', label: 'Popunder', enabled: false, zoneId: '' },
          smartLink: { key: 'smartLink', label: 'SmartLink', enabled: false, zoneId: '' },
        },
      });
    }

    // 2. Public contact form
    if (route === 'contact' && request.method === 'POST') {
      const body: any = await request.json().catch(() => ({}));
      const name = String(body?.name || '').trim();
      const email = String(body?.email || '').trim();
      const topic = String(body?.topic || 'General Feedback').trim();
      const message = String(body?.message || '').trim();
      if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
        return json({ error: 'Please complete all required contact fields.' }, 400);
      }
      const id = `contact_msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await baseQuery(env, {
        table: 'admin_settings',
        action: 'insert',
        key: id,
        data: {
          setting_key: id,
          setting_value: JSON.stringify({ id, name, email, topic, message, createdAt: new Date().toISOString() }),
          updated_at: new Date().toISOString(),
        },
      });
      return json({ ok: true, id });
    }

    // 3. Public analytics hit
    if (route === 'analytics/hit' && request.method === 'POST') {
      const body: any = await request.json().catch(() => ({}));
      const path = String(body?.path || '/').split('?')[0] || '/';
      const visitorId = String(body?.visitorId || '').trim() || `anon_${Date.now()}`;
      const referrer = String(body?.referrer || '');
      const ua = request.headers.get('user-agent') || '';
      const botName = detectBot(ua);
      const countryCode = String(request.headers.get('cf-ipcountry') || 'XX').toUpperCase();

      const existing = await baseQuery(env, {
        table: 'admin_settings',
        action: 'select',
        filters: [{ field: 'setting_key', op: 'eq', value: 'site_analytics_v1' }],
        limit: 1,
      }).catch(() => []);

      const row = existing?.[0];
      let store: any = { totalHumanViews: 0, totalBotCrawls: 0, visitors: {}, pages: {}, referrers: {}, bots: {}, countries: {} };
      if (row?.setting_value) {
        try {
          store = { ...store, ...JSON.parse(row.setting_value) };
        } catch {}
      }

      const now = new Date().toISOString();
      if (!store.pages[path]) store.pages[path] = { humanViews: 0, visitorIds: [], botCrawls: 0, referralViews: 0, referrers: {} };

      if (botName) {
        store.totalBotCrawls += 1;
        store.pages[path].botCrawls += 1;
        if (!store.bots[botName]) store.bots[botName] = { crawls: 0, lastSeen: now, pages: {} };
        store.bots[botName].crawls += 1;
        store.bots[botName].lastSeen = now;
        store.bots[botName].pages[path] = (store.bots[botName].pages[path] || 0) + 1;
      } else {
        store.totalHumanViews += 1;
        store.pages[path].humanViews += 1;
        if (!store.pages[path].visitorIds.includes(visitorId)) store.pages[path].visitorIds.push(visitorId);
        if (!store.visitors[visitorId]) store.visitors[visitorId] = { firstSeen: now, lastSeen: now, countryCode, views: 0 };
        store.visitors[visitorId].lastSeen = now;
        store.visitors[visitorId].views += 1;
        if (!store.countries[countryCode]) store.countries[countryCode] = { code: countryCode, flag: countryFlag(countryCode), views: 0, visitorIds: [] };
        store.countries[countryCode].views += 1;
        if (!store.countries[countryCode].visitorIds.includes(visitorId)) store.countries[countryCode].visitorIds.push(visitorId);

        if (referrer) {
          try {
            const host = new URL(referrer).hostname.replace(/^www\./i, '').toLowerCase();
            if (host && host !== 'nollywood.top' && host !== 'nollywood-top.pages.dev' && host !== 'localhost') {
              store.pages[path].referralViews += 1;
              store.pages[path].referrers[host] = (store.pages[path].referrers[host] || 0) + 1;
              if (!store.referrers[host]) store.referrers[host] = { visits: 0, visitorIds: [], topPages: {} };
              store.referrers[host].visits += 1;
              if (!store.referrers[host].visitorIds.includes(visitorId)) store.referrers[host].visitorIds.push(visitorId);
              store.referrers[host].topPages[path] = (store.referrers[host].topPages[path] || 0) + 1;
            }
          } catch {}
        }
      }

      const payload = { setting_key: 'site_analytics_v1', setting_value: JSON.stringify(store), updated_at: now };
      if (row) {
        await baseQuery(env, {
          table: 'admin_settings',
          action: 'update',
          filters: [{ field: 'setting_key', op: 'eq', value: 'site_analytics_v1' }],
          data: payload,
        });
      } else {
        await baseQuery(env, { table: 'admin_settings', action: 'insert', key: 'site_analytics_v1', data: payload });
      }
      return json({ ok: true, kind: botName ? 'bot' : 'human' });
    }

    // 4. Admin routes (/api/control-nwood/*)
    if (route.startsWith('control-nwood/')) {
      const sub = route.slice('control-nwood/'.length);
      const secret = getSecret(env);
      const bearer = String(request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();

      if (sub === 'auth/status') {
        const settings = await baseQuery(env, { table: 'admin_settings', action: 'select', limit: 50 }).catch(() => []);
        const hashRow = settings.find((r) => r.setting_key === 'admin_password_hash');
        const profileRow = settings.find((r) => r.setting_key === 'admin_account_profile');
        let adminAccount = null;
        try {
          adminAccount = profileRow?.setting_value ? JSON.parse(profileRow.setting_value) : null;
        } catch {}
        const envPass = (env.ADMIN_PASSCODE || '').trim();
        const session = await verifyToken(bearer, secret);
        return json({
          authenticated: Boolean(session),
          requiresSetup: !envPass && !hashRow?.setting_value,
          authMode: envPass ? 'env_passcode' : hashRow?.setting_value ? 'claimed_account' : 'unclaimed',
          adminAccount,
          baseConfigured: Boolean(env.BASE_API_KEY),
          baseKeyType: String(env.BASE_API_KEY || '').startsWith('pkdb_sec_') ? 'secret' : 'publishable',
          geminiConfigured: Boolean(env.GEMINI_API_KEY),
        });
      }

      if (sub === 'auth/setup' && request.method === 'POST') {
        const body: any = await request.json().catch(() => ({}));
        const name = String(body?.name || '').trim();
        const email = String(body?.email || '').trim().toLowerCase();
        const password = String(body?.password || '');
        if (name.length < 2 || !email.includes('@') || password.length < 6) {
          return json({ error: 'Name, valid email, and password (6+ chars) required.' }, 400);
        }
        const passHash = `sha256:${await sha256Hex(`${email}:${password}:${secret}`)}`;
        const profile = { name, email, createdAt: new Date().toISOString() };
        await baseQuery(env, {
          table: 'admin_settings',
          action: 'upsert',
          key: 'admin_password_hash',
          data: { setting_key: 'admin_password_hash', setting_value: passHash, updated_at: profile.createdAt },
        });
        await baseQuery(env, {
          table: 'admin_settings',
          action: 'upsert',
          key: 'admin_account_profile',
          data: { setting_key: 'admin_account_profile', setting_value: JSON.stringify(profile), updated_at: profile.createdAt },
        });
        const token = await signToken({ role: 'control_nwood_admin', ...profile, exp: Date.now() + 12 * 3600 * 1000 }, secret);
        return json({ ok: true, token, adminAccount: profile });
      }

      if (sub === 'auth/login' && request.method === 'POST') {
        const body: any = await request.json().catch(() => ({}));
        const email = String(body?.email || '').trim().toLowerCase();
        const password = String(body?.password || '');
        const envPass = (env.ADMIN_PASSCODE || '').trim();
        if (envPass && password === envPass) {
          const token = await signToken({ role: 'control_nwood_admin', name: 'Admin', exp: Date.now() + 12 * 3600 * 1000 }, secret);
          return json({ ok: true, token });
        }
        const settings = await baseQuery(env, { table: 'admin_settings', action: 'select', limit: 50 });
        const hashRow = settings.find((r) => r.setting_key === 'admin_password_hash');
        const profileRow = settings.find((r) => r.setting_key === 'admin_account_profile');
        const profile = profileRow?.setting_value ? JSON.parse(profileRow.setting_value) : null;
        const candidate = `sha256:${await sha256Hex(`${email || profile?.email || ''}:${password}:${secret}`)}`;
        if (!hashRow?.setting_value || hashRow.setting_value !== candidate) {
          return json({ error: 'Incorrect admin credentials.' }, 401);
        }
        const token = await signToken({ role: 'control_nwood_admin', ...profile, exp: Date.now() + 12 * 3600 * 1000 }, secret);
        return json({ ok: true, token, adminAccount: profile });
      }

      // All other admin routes require valid Bearer session
      const session = await verifyToken(bearer, secret);
      if (!session) return json({ error: 'Admin authentication required.' }, 401);

      if (sub === 'overview') {
        const [channels, movies, cast, runs, settings] = await Promise.all([
          baseQuery(env, { table: 'channels', action: 'select', limit: 100 }),
          baseQuery(env, { table: 'movies', action: 'select', limit: 200, order: { column: 'published_at', ascending: false } }),
          baseQuery(env, { table: 'cast_members', action: 'select', limit: 500 }),
          baseQuery(env, { table: 'sync_runs', action: 'select', limit: 20, order: { column: 'ran_at', ascending: false } }).catch(() => []),
          baseQuery(env, { table: 'admin_settings', action: 'select', limit: 200 }).catch(() => []),
        ]);
        const contactMessages = settings
          .filter((r) => String(r.setting_key || '').startsWith('contact_msg_') && r.setting_value)
          .map((r) => {
            try {
              return JSON.parse(r.setting_value);
            } catch {
              return null;
            }
          })
          .filter(Boolean);
        return json({
          movies,
          channels,
          cast,
          runs,
          contactMessages,
          integrations: {
            baseConfigured: Boolean(env.BASE_API_KEY),
            baseKeyType: String(env.BASE_API_KEY || '').startsWith('pkdb_sec_') ? 'secret' : 'publishable',
            youtubeConfigured: Boolean(env.YOUTUBE_API_KEY),
            geminiConfigured: Boolean(env.GEMINI_API_KEY),
            siteUrl: env.SITE_URL || 'https://nollywood.top',
          },
        });
      }

      if (sub === 'analytics') {
        const rows = await baseQuery(env, {
          table: 'admin_settings',
          action: 'select',
          filters: [{ field: 'setting_key', op: 'eq', value: 'site_analytics_v1' }],
          limit: 1,
        }).catch(() => []);
        let store: any = { totalHumanViews: 0, totalBotCrawls: 0, visitors: {}, pages: {}, referrers: {}, bots: {}, countries: {} };
        try {
          if (rows?.[0]?.setting_value) store = { ...store, ...JSON.parse(rows[0].setting_value) };
        } catch {}
        return json({
          ok: true,
          analytics: {
            totals: {
              uniqueVisitors: Object.keys(store.visitors || {}).length,
              totalHumanViews: store.totalHumanViews || 0,
              totalBotCrawls: store.totalBotCrawls || 0,
              totalExternalReferrals: Object.values(store.referrers || {}).reduce((s: number, r: any) => s + (r.visits || 0), 0),
              countriesCount: Object.keys(store.countries || {}).length,
            },
            topPages: Object.entries(store.pages || {}).map(([path, p]: [string, any]) => ({
              path,
              humanViews: p.humanViews || 0,
              uniqueVisitors: (p.visitorIds || []).length,
              botCrawls: p.botCrawls || 0,
              referralViews: p.referralViews || 0,
              topReferrer: Object.entries(p.referrers || {}).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || 'Direct',
            })),
            pagesWithHighestReferrers: Object.entries(store.pages || {})
              .filter(([, p]: [string, any]) => (p.referralViews || 0) > 0)
              .map(([path, p]: [string, any]) => ({
                path,
                referralViews: p.referralViews || 0,
                topReferrer: Object.entries(p.referrers || {}).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || 'Direct',
              })),
            biggestReferrers: Object.entries(store.referrers || {}).map(([host, r]: [string, any]) => ({
              host,
              visits: r.visits || 0,
              uniqueVisitors: (r.visitorIds || []).length,
              topPage: Object.entries(r.topPages || {}).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || '/',
            })),
            bots: Object.entries(store.bots || {}).map(([name, b]: [string, any]) => ({
              name,
              crawls: b.crawls || 0,
              lastSeen: b.lastSeen || '',
            })),
            countries: Object.values(store.countries || {}).map((c: any) => ({
              code: c.code,
              flag: c.flag,
              views: c.views || 0,
              uniqueVisitors: (c.visitorIds || []).length,
            })),
          },
        });
      }

      if (sub === 'movies' && request.method === 'POST') {
        const b: any = await request.json().catch(() => ({}));
        const row = {
          slug: b.slug,
          title: b.title,
          youtube_video_id: b.youtube_video_id || '',
          channel_id: b.channel_id,
          release_date: b.release_date || null,
          duration_seconds: Number(b.duration_seconds || 0),
          thumbnail_url: b.thumbnail_url || '',
          synopsis: b.synopsis || '',
          ending_explained: b.ending_explained || '',
          part_info: b.part_info || 'Full Feature',
          editorial_locked: b.editorial_locked !== false,
          pseo_json: JSON.stringify(b.pseo || {}),
          updated_at: new Date().toISOString(),
        };
        const saved = await baseQuery(env, { table: 'movies', action: 'upsert', key: b.slug, data: row });
        return json({ ok: true, movie: saved?.[0] || row });
      }

      if (sub.startsWith('movies/') && request.method === 'DELETE') {
        const slug = decodeURIComponent(sub.slice('movies/'.length));
        await baseQuery(env, { table: 'movies', action: 'delete', filters: [{ field: 'slug', op: 'eq', value: slug }] });
        return json({ ok: true });
      }

      if (sub === 'cast' && request.method === 'POST') {
        const b: any = await request.json().catch(() => ({}));
        const slug = String(b.slug || b.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const saved = await baseQuery(env, {
          table: 'cast_members',
          action: 'upsert',
          key: slug,
          data: { ...b, slug, updated_at: new Date().toISOString() },
        });
        return json({ ok: true, person: saved?.[0] || { ...b, slug } });
      }

      if (sub === 'cast/upload-avatar' && request.method === 'POST') {
        const body: any = await request.json().catch(() => ({}));
        const dataUrl = String(body?.dataUrl || '');
        const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/i.exec(dataUrl);
        if (!match) return json({ error: 'Invalid image data URL.' }, 400);
        const mimeType = match[1].toLowerCase();
        const bin = Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0));
        const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
        const baseUrl = (env.BASE_API_URL || 'https://base.pookietech.com').replace(/\/+$/, '');
        const form = new FormData();
        form.append('file', new Blob([bin], { type: mimeType }), `${body?.slug || 'avatar'}-${Date.now()}.${ext}`);
        form.append('bucket', 'nollywood-media');
        const upRes = await fetch(`${baseUrl}/storage`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${(env.BASE_API_KEY || '').trim()}` },
          body: form,
        });
        const upJson: any = await upRes.json().catch(() => ({}));
        if (!upRes.ok || !upJson?.url) {
          return json({ error: upJson?.error?.message || 'Base Storage upload failed.' }, 502);
        }
        return json({ ok: true, url: upJson.url });
      }

      if (sub === 'channels' && request.method === 'POST') {
        const b: any = await request.json().catch(() => ({}));
        const slug = String(b.slug || b.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const saved = await baseQuery(env, {
          table: 'channels',
          action: 'upsert',
          key: slug,
          data: { ...b, slug, updated_at: new Date().toISOString() },
        });
        return json({ ok: true, channel: saved?.[0] || { ...b, slug } });
      }

      if (sub.startsWith('channels/') && request.method === 'DELETE') {
        const slug = decodeURIComponent(sub.slice('channels/'.length));
        await baseQuery(env, { table: 'channels', action: 'delete', filters: [{ field: 'slug', op: 'eq', value: slug }] });
        return json({ ok: true });
      }

      if (sub === 'ad-config' && request.method === 'POST') {
        const body: any = await request.json().catch(() => ({}));
        await baseQuery(env, {
          table: 'admin_settings',
          action: 'upsert',
          key: 'monetag_ad_config',
          data: { setting_key: 'monetag_ad_config', setting_value: JSON.stringify(body?.slots || body), updated_at: new Date().toISOString() },
        });
        return json({ ok: true });
      }

      if (sub.startsWith('ai/') && request.method === 'POST') {
        const apiKey = (env.GEMINI_API_KEY || '').trim();
        if (!apiKey) return json({ error: 'GEMINI_API_KEY is not configured in Cloudflare Pages.' }, 400);
        const aiRoute = sub.slice('ai/'.length);
        const model = (env.GEMINI_MODEL || '').trim() || 'gemini-4-helium';
        const body: any = await request.json().catch(() => ({}));
        const movie = body?.movie || { title: body?.movieTitle || '' };
        const wiki = await fetchWikipediaSummary(movie.title || '');
        const sources = wiki ? `WIKIPEDIA:\n${wiki}` : '';
        const promptText =
          aiRoute === 'discuss'
            ? `Movie: ${movie.title}\n${sources}\n\nQuestion: ${body?.message || ''}`
            : `Movie: ${movie.title} (${movie.channel_name || ''})\nSection: ${body?.section || aiRoute}\n${sources}\n\nWrite in plain everyday Nigerian film-reviewer English. Do not use big cliché words. Only state verified facts; leave unknown fields empty "". Return valid JSON.`;
        const gemRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model, input: promptText, store: false }),
          }
        );
        const gemJson: any = await gemRes.json().catch(() => ({}));
        if (!gemRes.ok) return json({ error: gemJson?.error?.message || 'Gemini API error' }, 502);
        const text = gemJson?.outputs?.[0]?.text || gemJson?.output_text || '';
        if (aiRoute === 'discuss') return json({ ok: true, reply: text, model });
        const cleaned = String(text).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
        return json({ ok: true, section: body?.section, data: JSON.parse(cleaned) });
      }

      if (sub.startsWith('sync/') && request.method === 'POST') {
        const ytKey = (env.YOUTUBE_API_KEY || '').trim();
        if (!ytKey) return json({ error: 'YOUTUBE_API_KEY is not configured in Cloudflare Pages.' }, 400);
        const dryRun = sub === 'sync/dry-run';
        const sinceMs = Date.parse(env.YOUTUBE_SYNC_SINCE || '2026-11-01T00:00:00Z');
        const channels = (await baseQuery(env, { table: 'channels', action: 'select', limit: 30 })).filter((c) => c.is_active !== false);

        let itemsImported = 0;
        for (const ch of channels.slice(0, 6)) {
          if (!ch.handle && !ch.youtube_channel_id) continue;
          const q = ch.youtube_channel_id
            ? `id=${encodeURIComponent(ch.youtube_channel_id)}`
            : `forHandle=${encodeURIComponent(String(ch.handle).replace(/^@/, ''))}`;
          const cRes = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=contentDetails&${q}&key=${ytKey}`);
          const cJson: any = await cRes.json().catch(() => ({}));
          const uploads = cJson?.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
          if (!uploads) continue;

          const pRes = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${uploads}&maxResults=12&key=${ytKey}`);
          const pJson: any = await pRes.json().catch(() => ({}));
          const ids = (pJson?.items || []).map((i: any) => i.contentDetails?.videoId).filter(Boolean);
          if (!ids.length) continue;

          const vRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${ids.join(',')}&key=${ytKey}`);
          const vJson: any = await vRes.json().catch(() => ({}));
          for (const v of vJson?.items || []) {
            const dur = parseDuration(v.contentDetails?.duration);
            const pubMs = Date.parse(v.snippet?.publishedAt || '');
            if (dur < 1800 || Number.isNaN(pubMs) || pubMs < sinceMs) continue;
            if (!dryRun) {
              const slug = `${String(v.snippet?.title || 'movie').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)}-${v.id.toLowerCase()}`;
              await baseQuery(env, {
                table: 'movies',
                action: 'upsert',
                key: v.id,
                data: {
                  youtube_video_id: v.id,
                  channel_id: ch.id,
                  slug,
                  title: v.snippet?.title || 'Untitled',
                  release_date: String(v.snippet?.publishedAt || '').slice(0, 10),
                  duration_seconds: dur,
                  thumbnail_url: v.snippet?.thumbnails?.high?.url || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
                  views_snapshot: Number(v.statistics?.viewCount || 0),
                  published_at: v.snippet?.publishedAt || null,
                },
              });
            }
            itemsImported += 1;
          }
        }
        return json({ ok: true, dryRun, itemsImported, channelsChecked: channels.length });
      }

      return json({ error: `Unknown admin route: ${sub}` }, 404);
    }

    // 5. Public Catalog routes
    const [channels, moviesRaw, castMembers, movieCast] = await Promise.all([
      baseQuery(env, { table: 'channels', action: 'select', limit: 100 }),
      baseQuery(env, { table: 'movies', action: 'select', limit: 250, order: { column: 'published_at', ascending: false } }),
      baseQuery(env, { table: 'cast_members', action: 'select', limit: 500 }),
      baseQuery(env, { table: 'movie_cast', action: 'select', limit: 1000 }),
    ]);

    const activeChannels = channels.filter((c) => c.is_active !== false);
    const channelMap = new Map(activeChannels.map((c) => [String(c.id), c]));
    const castMap = new Map(castMembers.map((c) => [String(c.id), c]));
    const movies = moviesRaw.map((m) => hydrateMovie(m, channelMap, movieCast, castMap));

    const lists = [
      { slug: 'trending-this-week', title: 'Trending Nollywood Releases', subtitle: 'Recent official YouTube premieres across our active channel hubs.', criteria: 'recent' },
      { slug: 'most-viewed', title: 'Most-Viewed YouTube Features', subtitle: 'Full-length Nollywood releases ranked by YouTube view snapshots.', criteria: 'views' },
      { slug: 'essential-dramas', title: 'Essential Lagos & Family Dramas', subtitle: 'Editorial picks with cast tables, plot breakdowns, and ending analyses.', criteria: 'editorial' },
      { slug: 'multi-part-sagas', title: 'Multi-Part Sagas & Complete Editions', subtitle: 'Extended two-part family epics and complete editions.', criteria: 'multipart' },
    ];

    if (route === 'home') {
      return json({
        leadMovie: movies[0] || null,
        secondaryFeatures: movies.slice(1, 4),
        recentMovies: movies.slice(4, 10),
        channels: activeChannels.map((c) => ({ ...c, movie_count: movies.filter((m) => m.channel_slug === c.slug).length })),
        featuredCast: castMembers.slice(0, 6),
        lists,
        totals: { channels: activeChannels.length, movies: movies.length, cast: castMembers.length },
      });
    }

    if (route === 'channels') {
      return json({
        channels: activeChannels.map((c) => ({ ...c, movie_count: movies.filter((m) => m.channel_slug === c.slug).length })),
      });
    }

    if (route.startsWith('channels/')) {
      const slug = decodeURIComponent(route.slice('channels/'.length));
      const channel = activeChannels.find((c) => c.slug === slug);
      if (!channel) return json({ error: 'Channel hub not found' }, 404);
      return json({ channel: { ...channel, movies: movies.filter((m) => m.channel_slug === slug) } });
    }

    if (route === 'movies') return json({ movies });

    if (route.startsWith('movies/')) {
      const slug = decodeURIComponent(route.slice('movies/'.length));
      const movie = movies.find((m) => m.slug === slug);
      if (!movie) return json({ error: 'Movie guide not found' }, 404);
      const related = movies.filter((m) => m.slug !== slug).slice(0, 4);
      return json({ movie: { ...movie, related } });
    }

    if (route === 'cast') {
      return json({
        cast: castMembers.map((p) => ({
          ...p,
          credit_count: movieCast.filter((mc) => String(mc.cast_member_id) === String(p.id)).length,
        })),
      });
    }

    if (route.startsWith('cast/')) {
      const slug = decodeURIComponent(route.slice('cast/'.length));
      const person = castMembers.find((p) => p.slug === slug);
      if (!person) return json({ error: 'Cast member not found' }, 404);
      const credits = movieCast
        .filter((mc) => String(mc.cast_member_id) === String(person.id))
        .map((mc) => {
          const m = movies.find((mv) => String(mv.id) === String(mc.movie_id));
          return m ? { ...m, character_name: mc.character_name, credit_order: mc.credit_order } : null;
        })
        .filter(Boolean);
      return json({ person: { ...person, credits } });
    }

    if (route === 'lists') return json({ lists });

    if (route.startsWith('lists/')) {
      const slug = decodeURIComponent(route.slice('lists/'.length));
      const list = lists.find((l) => l.slug === slug);
      if (!list) return json({ error: 'Curated list not found' }, 404);
      const sorted =
        list.criteria === 'views'
          ? [...movies].sort((a, b) => Number(b.views_snapshot || 0) - Number(a.views_snapshot || 0))
          : movies;
      return json({ list: { ...list, movies: sorted.slice(0, 12) } });
    }

    if (route === 'search') {
      const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
      const ch = String(url.searchParams.get('channel') || '').trim();
      const results = movies.filter((m) => {
        if (ch && m.channel_slug !== ch) return false;
        if (!q) return true;
        return m.title.toLowerCase().includes(q) || String(m.synopsis || '').toLowerCase().includes(q);
      });
      return json({ query: q, channel: ch, indexable: Boolean(q && results.length > 0), results });
    }

    return json({ error: `Unknown API route: ${route}` }, 404);
  } catch (err: any) {
    return json({ error: err?.message || 'Cloudflare API error' }, 500);
  }
}

