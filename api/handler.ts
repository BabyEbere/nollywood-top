import crypto from 'node:crypto';

async function baseQuery(payload: Record<string, unknown>): Promise<any[]> {
  const baseUrl = (process.env.BASE_API_URL || 'https://base.pookietech.com').replace(/\/+$/, '');
  const apiKey = (process.env.BASE_API_KEY || '').trim();
  if (!apiKey) throw new Error('BASE_API_KEY is not configured in Vercel.');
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

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function hashScryptPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password || ''), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyScryptPasswordHash(password: string, storedHash: string): boolean {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(String(password || ''), salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function signToken(payload: Record<string, unknown>, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = sha256Hex(`${encoded}.${secret}`);
  return `${encoded}.${sig}`;
}

function verifyToken(token: string, secret: string): Record<string, any> | null {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const expected = sha256Hex(`${parts[0]}.${secret}`);
  if (parts[1] !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (!parsed?.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getSecret(): string {
  return (process.env.SESSION_SECRET || process.env.BASE_API_KEY || 'nollywood-vercel-secret').trim();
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

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  const rawPath = Array.isArray(req.query?.path) ? req.query.path.join('/') : String(req.query?.path || '');
  const route = rawPath.replace(/^\/+|\/+$/g, '');
  const body = req.body && typeof req.body === 'object' ? req.body : {};

  try {
    if (route === 'ad-config' && req.method === 'GET') {
      const settings = await baseQuery({
        table: 'admin_settings',
        action: 'select',
        filters: [{ field: 'setting_key', op: 'eq', value: 'monetag_ad_config' }],
        limit: 1,
      }).catch(() => []);
      let saved: any = {};
      try {
        if (settings?.[0]?.setting_value) saved = JSON.parse(settings[0].setting_value);
      } catch {}
      return res.status(200).json({
        slots: {
          inPagePush: { key: 'inPagePush', label: 'In-Page Push', enabled: saved?.inPagePush?.enabled ?? process.env.AD_IN_PAGE_PUSH === 'true', zoneId: saved?.inPagePush?.zoneId || process.env.MONETAG_IN_PAGE_ZONE || '' },
          vignette: { key: 'vignette', label: 'Vignette Banner', enabled: saved?.vignette?.enabled ?? process.env.AD_VIGNETTE === 'true', zoneId: saved?.vignette?.zoneId || process.env.MONETAG_VIGNETTE_ZONE || '' },
          pushNotifications: { key: 'pushNotifications', label: 'Push Notifications', enabled: saved?.pushNotifications?.enabled ?? process.env.AD_PUSH_NOTIFICATIONS === 'true', zoneId: saved?.pushNotifications?.zoneId || process.env.MONETAG_PUSH_ZONE || '' },
          popunder: { key: 'popunder', label: 'Popunder', enabled: false, zoneId: '' },
          smartLink: { key: 'smartLink', label: 'SmartLink', enabled: false, zoneId: '' },
        },
      });
    }

    if (route === 'contact' && req.method === 'POST') {
      const name = String(body?.name || '').trim();
      const email = String(body?.email || '').trim();
      const topic = String(body?.topic || 'General Feedback').trim();
      const message = String(body?.message || '').trim();
      if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
        return res.status(400).json({ error: 'Please complete all required contact fields.' });
      }
      const id = `contact_msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await baseQuery({
        table: 'admin_settings',
        action: 'insert',
        key: id,
        data: {
          setting_key: id,
          setting_value: JSON.stringify({ id, name, email, topic, message, createdAt: new Date().toISOString() }),
          updated_at: new Date().toISOString(),
        },
      });
      return res.status(200).json({ ok: true, id });
    }

    if (route === 'analytics/hit' && req.method === 'POST') {
      const path = String(body?.path || '/').split('?')[0] || '/';
      const visitorId = String(body?.visitorId || '').trim() || `anon_${Date.now()}`;
      const referrer = String(body?.referrer || '');
      const ua = String(req.headers?.['user-agent'] || '');
      const botName = detectBot(ua);
      const countryCode = String(req.headers?.['cf-ipcountry'] || req.headers?.['x-vercel-ip-country'] || 'XX').toUpperCase();

      const existing = await baseQuery({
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
            if (host && host !== 'nollywood.top' && !host.endsWith('.vercel.app') && host !== 'localhost') {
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
        await baseQuery({
          table: 'admin_settings',
          action: 'update',
          filters: [{ field: 'setting_key', op: 'eq', value: 'site_analytics_v1' }],
          data: payload,
        });
      } else {
        await baseQuery({ table: 'admin_settings', action: 'insert', key: 'site_analytics_v1', data: payload });
      }
      return res.status(200).json({ ok: true, kind: botName ? 'bot' : 'human' });
    }

    if (route.startsWith('control-nwood/')) {
      const sub = route.slice('control-nwood/'.length);
      const secret = getSecret();
      const bearer = String(req.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();

      if (sub === 'auth/status') {
        const settings = await baseQuery({ table: 'admin_settings', action: 'select', limit: 50 }).catch(() => []);
        const hashRow = settings.find((r) => r.setting_key === 'admin_password_hash');
        const profileRow = settings.find((r) => r.setting_key === 'admin_account_profile');
        let adminAccount = null;
        try {
          adminAccount = profileRow?.setting_value ? JSON.parse(profileRow.setting_value) : null;
        } catch {}
        const envPass = (process.env.ADMIN_PASSCODE || '').trim();
        const session = verifyToken(bearer, secret);
        return res.status(200).json({
          authenticated: Boolean(session),
          requiresSetup: !envPass && !hashRow?.setting_value,
          authMode: envPass ? 'env_passcode' : hashRow?.setting_value ? 'claimed_account' : 'unclaimed',
          adminAccount,
          baseConfigured: Boolean(process.env.BASE_API_KEY),
          baseKeyType: String(process.env.BASE_API_KEY || '').startsWith('pkdb_sec_') ? 'secret' : 'publishable',
          geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
        });
      }

      if (sub === 'auth/setup' && req.method === 'POST') {
        const name = String(body?.name || '').trim();
        const email = String(body?.email || '').trim().toLowerCase();
        const password = String(body?.password || '');
        if (name.length < 2 || !email.includes('@') || password.length < 6) {
          return res.status(400).json({ error: 'Name, valid email, and password (6+ chars) required.' });
        }
        const passHash = hashScryptPassword(password);
        const profile = { name, email, createdAt: new Date().toISOString() };
        await baseQuery({
          table: 'admin_settings',
          action: 'upsert',
          key: 'admin_password_hash',
          data: { setting_key: 'admin_password_hash', setting_value: passHash, updated_at: profile.createdAt },
        });
        await baseQuery({
          table: 'admin_settings',
          action: 'upsert',
          key: 'admin_account_profile',
          data: { setting_key: 'admin_account_profile', setting_value: JSON.stringify(profile), updated_at: profile.createdAt },
        });
        const token = signToken({ role: 'control_nwood_admin', ...profile, exp: Date.now() + 12 * 3600 * 1000 }, secret);
        return res.status(200).json({ ok: true, token, adminAccount: profile });
      }

      if (sub === 'auth/login' && req.method === 'POST') {
        const email = String(body?.email || '').trim().toLowerCase();
        const password = String(body?.password || '');
        const envPass = (process.env.ADMIN_PASSCODE || '').trim();
        if (envPass && password === envPass) {
          const token = signToken({ role: 'control_nwood_admin', name: 'Admin', exp: Date.now() + 12 * 3600 * 1000 }, secret);
          return res.status(200).json({ ok: true, token });
        }
        const settings = await baseQuery({ table: 'admin_settings', action: 'select', limit: 50 });
        const hashRow = settings.find((r) => r.setting_key === 'admin_password_hash');
        const profileRow = settings.find((r) => r.setting_key === 'admin_account_profile');
        const profile = profileRow?.setting_value ? JSON.parse(profileRow.setting_value) : null;
        const storedHash = String(hashRow?.setting_value || '');
        if (!storedHash) {
          return res.status(401).json({ error: 'Incorrect admin credentials.' });
        }
        if (profile?.email && email && email !== String(profile.email).trim().toLowerCase()) {
          return res.status(401).json({ error: 'Incorrect admin credentials.' });
        }
        const matchesScrypt = storedHash.startsWith('scrypt:') && verifyScryptPasswordHash(password, storedHash);
        const matchesSha256 =
          storedHash.startsWith('sha256:') &&
          storedHash === `sha256:${sha256Hex(`${email || profile?.email || ''}:${password}:${secret}`)}`;
        if (!matchesScrypt && !matchesSha256) {
          return res.status(401).json({ error: 'Incorrect admin credentials.' });
        }
        const token = signToken({ role: 'control_nwood_admin', ...profile, exp: Date.now() + 12 * 3600 * 1000 }, secret);
        return res.status(200).json({ ok: true, token, adminAccount: profile });
      }

      const session = verifyToken(bearer, secret);
      if (!session) return res.status(401).json({ error: 'Admin authentication required.' });

      if (sub === 'overview') {
        const [channels, movies, cast, runs, settings] = await Promise.all([
          baseQuery({ table: 'channels', action: 'select', limit: 100 }),
          baseQuery({ table: 'movies', action: 'select', limit: 200, order: { column: 'published_at', ascending: false } }),
          baseQuery({ table: 'cast_members', action: 'select', limit: 500 }),
          baseQuery({ table: 'sync_runs', action: 'select', limit: 20, order: { column: 'ran_at', ascending: false } }).catch(() => []),
          baseQuery({ table: 'admin_settings', action: 'select', limit: 200 }).catch(() => []),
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
        return res.status(200).json({
          movies,
          channels,
          cast,
          runs,
          contactMessages,
          integrations: {
            baseConfigured: Boolean(process.env.BASE_API_KEY),
            baseKeyType: String(process.env.BASE_API_KEY || '').startsWith('pkdb_sec_') ? 'secret' : 'publishable',
            youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY),
            geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
            siteUrl: (process.env.SITE_URL || 'https://nollywood.top').trim(),
          },
        });
      }

      if (sub === 'analytics') {
        const rows = await baseQuery({
          table: 'admin_settings',
          action: 'select',
          filters: [{ field: 'setting_key', op: 'eq', value: 'site_analytics_v1' }],
          limit: 1,
        }).catch(() => []);
        let store: any = { totalHumanViews: 0, totalBotCrawls: 0, visitors: {}, pages: {}, referrers: {}, bots: {}, countries: {} };
        try {
          if (rows?.[0]?.setting_value) store = { ...store, ...JSON.parse(rows[0].setting_value) };
        } catch {}
        return res.status(200).json({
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

      if (sub === 'movies' && req.method === 'POST') {
        const row = {
          slug: body.slug,
          title: body.title,
          youtube_video_id: body.youtube_video_id || '',
          channel_id: body.channel_id,
          release_date: body.release_date || null,
          duration_seconds: Number(body.duration_seconds || 0),
          thumbnail_url: body.thumbnail_url || '',
          synopsis: body.synopsis || '',
          ending_explained: body.ending_explained || '',
          part_info: body.part_info || 'Full Feature',
          editorial_locked: body.editorial_locked !== false,
          pseo_json: JSON.stringify(body.pseo || {}),
          updated_at: new Date().toISOString(),
        };
        const saved = await baseQuery({ table: 'movies', action: 'upsert', key: body.slug, data: row });
        return res.status(200).json({ ok: true, movie: saved?.[0] || row });
      }

      if (sub.startsWith('movies/') && req.method === 'DELETE') {
        const slug = decodeURIComponent(sub.slice('movies/'.length));
        await baseQuery({ table: 'movies', action: 'delete', filters: [{ field: 'slug', op: 'eq', value: slug }] });
        return res.status(200).json({ ok: true });
      }

      if (sub === 'cast' && req.method === 'POST') {
        const slug = String(body.slug || body.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const saved = await baseQuery({
          table: 'cast_members',
          action: 'upsert',
          key: slug,
          data: { ...body, slug, updated_at: new Date().toISOString() },
        });
        return res.status(200).json({ ok: true, person: saved?.[0] || { ...body, slug } });
      }

      if (sub === 'cast/upload-avatar' && req.method === 'POST') {
        const dataUrl = String(body?.dataUrl || '');
        const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/i.exec(dataUrl);
        if (!match) return res.status(400).json({ error: 'Invalid image data URL.' });
        const mimeType = match[1].toLowerCase();
        const bin = Buffer.from(match[2], 'base64');
        const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
        const baseUrl = (process.env.BASE_API_URL || 'https://base.pookietech.com').replace(/\/+$/, '');
        const form = new FormData();
        form.append('file', new Blob([bin], { type: mimeType }), `${body?.slug || 'avatar'}-${Date.now()}.${ext}`);
        form.append('bucket', 'nollywood-media');
        const upRes = await fetch(`${baseUrl}/storage`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${(process.env.BASE_API_KEY || '').trim()}` },
          body: form,
        });
        const upJson: any = await upRes.json().catch(() => ({}));
        if (!upRes.ok || !upJson?.url) {
          return res.status(502).json({ error: upJson?.error?.message || 'Base Storage upload failed.' });
        }
        return res.status(200).json({ ok: true, url: upJson.url });
      }

      if (sub === 'channels' && req.method === 'POST') {
        const slug = String(body.slug || body.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const saved = await baseQuery({
          table: 'channels',
          action: 'upsert',
          key: slug,
          data: { ...body, slug, updated_at: new Date().toISOString() },
        });
        return res.status(200).json({ ok: true, channel: saved?.[0] || { ...body, slug } });
      }

      if (sub.startsWith('channels/') && req.method === 'DELETE') {
        const slug = decodeURIComponent(sub.slice('channels/'.length));
        await baseQuery({ table: 'channels', action: 'delete', filters: [{ field: 'slug', op: 'eq', value: slug }] });
        return res.status(200).json({ ok: true });
      }

      if (sub === 'ad-config' && req.method === 'POST') {
        await baseQuery({
          table: 'admin_settings',
          action: 'upsert',
          key: 'monetag_ad_config',
          data: { setting_key: 'monetag_ad_config', setting_value: JSON.stringify(body?.slots || body), updated_at: new Date().toISOString() },
        });
        return res.status(200).json({ ok: true });
      }

      if (sub.startsWith('ai/') && req.method === 'POST') {
        const apiKey = (process.env.GEMINI_API_KEY || '').trim();
        if (!apiKey) return res.status(400).json({ error: 'GEMINI_API_KEY is not configured in Vercel.' });
        const aiRoute = sub.slice('ai/'.length);
        const model = (process.env.GEMINI_MODEL || '').trim() || 'gemini-4-helium';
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
        if (!gemRes.ok) return res.status(502).json({ error: gemJson?.error?.message || 'Gemini API error' });
        const text = gemJson?.outputs?.[0]?.text || gemJson?.output_text || '';
        if (aiRoute === 'discuss') return res.status(200).json({ ok: true, reply: text, model });
        const cleaned = String(text).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
        return res.status(200).json({ ok: true, section: body?.section, data: JSON.parse(cleaned) });
      }

      if (sub.startsWith('sync/') && req.method === 'POST') {
        const ytKey = (process.env.YOUTUBE_API_KEY || '').trim();
        if (!ytKey) return res.status(400).json({ error: 'YOUTUBE_API_KEY is not configured in Vercel.' });
        const dryRun = sub === 'sync/dry-run';
        const sinceMs = Date.parse(process.env.YOUTUBE_SYNC_SINCE || '2026-11-01T00:00:00Z');
        const channels = (await baseQuery({ table: 'channels', action: 'select', limit: 30 })).filter((c) => c.is_active !== false);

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
              await baseQuery({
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
        return res.status(200).json({ ok: true, dryRun, itemsImported, channelsChecked: channels.length });
      }

      return res.status(404).json({ error: `Unknown admin route: ${sub}` });
    }

    const [channels, moviesRaw, castMembers, movieCast] = await Promise.all([
      baseQuery({ table: 'channels', action: 'select', limit: 100 }),
      baseQuery({ table: 'movies', action: 'select', limit: 250, order: { column: 'published_at', ascending: false } }),
      baseQuery({ table: 'cast_members', action: 'select', limit: 500 }),
      baseQuery({ table: 'movie_cast', action: 'select', limit: 1000 }),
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
      return res.status(200).json({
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
      return res.status(200).json({
        channels: activeChannels.map((c) => ({ ...c, movie_count: movies.filter((m) => m.channel_slug === c.slug).length })),
      });
    }

    if (route.startsWith('channels/')) {
      const slug = decodeURIComponent(route.slice('channels/'.length));
      const channel = activeChannels.find((c) => c.slug === slug);
      if (!channel) return res.status(404).json({ error: 'Channel hub not found' });
      return res.status(200).json({ channel: { ...channel, movies: movies.filter((m) => m.channel_slug === slug) } });
    }

    if (route === 'movies') return res.status(200).json({ movies });

    if (route.startsWith('movies/')) {
      const slug = decodeURIComponent(route.slice('movies/'.length));
      const movie = movies.find((m) => m.slug === slug);
      if (!movie) return res.status(404).json({ error: 'Movie guide not found' });
      const related = movies.filter((m) => m.slug !== slug).slice(0, 4);
      return res.status(200).json({ movie: { ...movie, related } });
    }

    if (route === 'cast') {
      return res.status(200).json({
        cast: castMembers.map((p) => ({
          ...p,
          credit_count: movieCast.filter((mc) => String(mc.cast_member_id) === String(p.id)).length,
        })),
      });
    }

    if (route.startsWith('cast/')) {
      const slug = decodeURIComponent(route.slice('cast/'.length));
      const person = castMembers.find((p) => p.slug === slug);
      if (!person) return res.status(404).json({ error: 'Cast member not found' });
      const credits = movieCast
        .filter((mc) => String(mc.cast_member_id) === String(person.id))
        .map((mc) => {
          const m = movies.find((mv) => String(mv.id) === String(mc.movie_id));
          return m ? { ...m, character_name: mc.character_name, credit_order: mc.credit_order } : null;
        })
        .filter(Boolean);
      return res.status(200).json({ person: { ...person, credits } });
    }

    if (route === 'lists') return res.status(200).json({ lists });

    if (route.startsWith('lists/')) {
      const slug = decodeURIComponent(route.slice('lists/'.length));
      const list = lists.find((l) => l.slug === slug);
      if (!list) return res.status(404).json({ error: 'Curated list not found' });
      const sorted =
        list.criteria === 'views'
          ? [...movies].sort((a, b) => Number(b.views_snapshot || 0) - Number(a.views_snapshot || 0))
          : movies;
      return res.status(200).json({ list: { ...list, movies: sorted.slice(0, 12) } });
    }

    if (route === 'search') {
      const q = String(req.query?.q || '').trim().toLowerCase();
      const ch = String(req.query?.channel || '').trim();
      const results = movies.filter((m) => {
        if (ch && m.channel_slug !== ch) return false;
        if (!q) return true;
        return m.title.toLowerCase().includes(q) || String(m.synopsis || '').toLowerCase().includes(q);
      });
      return res.status(200).json({ query: q, channel: ch, indexable: Boolean(q && results.length > 0), results });
    }

    return res.status(404).json({ error: `Unknown API route: ${route}` });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Vercel API error' });
  }
}

