// Base Function: admin
// Endpoint: https://base.pookietech.com/fn/<project-slug>/admin
// Handles: auth/status, auth/setup, auth/login, overview, movies, cast, channels, analytics

async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(String(input || ''));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function signToken(payload, secret) {
  const encoded = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const sig = await sha256Hex(`${encoded}.${secret}`);
  return `${encoded}.${sig}`;
}

async function verifyToken(token, secret) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const expected = await sha256Hex(`${parts[0]}.${secret}`);
  if (parts[1] !== expected) return null;
  try {
    const json = JSON.parse(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
    if (!json?.exp || Date.now() > json.exp) return null;
    return json;
  } catch {
    return null;
  }
}

async function baseQuery(fetchFn, env, payload) {
  const baseUrl = (env.BASE_API_URL || 'https://base.pookietech.com').replace(/\/+$/, '');
  const res = await fetchFn(`${baseUrl}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.BASE_API_KEY}` },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.error) throw new Error(json?.error?.message || `Base error (${res.status})`);
  return json.data || [];
}

function getSecret(env) {
  return (env.SESSION_SECRET || env.BASE_API_KEY || 'nollywood-fn-secret').trim();
}

export default async function handler(req, res, { env, fetch }) {
  try {
    const route = String(req.query?.route || '').replace(/^\/+|\/+$/g, '');
    const secret = getSecret(env);
    const bearer = String(req.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();

    if (route === 'auth/status') {
      const settings = await baseQuery(fetch, env, { table: 'admin_settings', action: 'select', limit: 50 }).catch(() => []);
      const hashRow = settings.find((r) => r.setting_key === 'admin_password_hash');
      const profileRow = settings.find((r) => r.setting_key === 'admin_account_profile');
      let adminAccount = null;
      try { adminAccount = profileRow?.setting_value ? JSON.parse(profileRow.setting_value) : null; } catch {}
      const envPass = (env.ADMIN_PASSCODE || '').trim();
      const session = await verifyToken(bearer, secret);
      return res.status(200).json({
        authenticated: Boolean(session),
        requiresSetup: !envPass && !hashRow?.setting_value,
        authMode: envPass ? 'env_passcode' : hashRow?.setting_value ? 'claimed_account' : 'unclaimed',
        adminAccount,
        baseConfigured: Boolean(env.BASE_API_KEY),
        baseKeyType: String(env.BASE_API_KEY || '').startsWith('pkdb_sec_') ? 'secret' : 'publishable',
        geminiConfigured: Boolean(env.GEMINI_API_KEY),
      });
    }

    if (route === 'auth/setup' && req.method === 'POST') {
      const name = String(req.body?.name || '').trim();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');
      if (name.length < 2 || !email.includes('@') || password.length < 6) {
        return res.status(400).json({ error: 'Name, valid email, and password (6+ chars) required.' });
      }
      const passHash = `sha256:${await sha256Hex(`${email}:${password}:${secret}`)}`;
      const profile = { name, email, createdAt: new Date().toISOString() };
      await baseQuery(fetch, env, {
        table: 'admin_settings',
        action: 'upsert',
        key: 'admin_password_hash',
        data: { setting_key: 'admin_password_hash', setting_value: passHash, updated_at: profile.createdAt },
      });
      await baseQuery(fetch, env, {
        table: 'admin_settings',
        action: 'upsert',
        key: 'admin_account_profile',
        data: { setting_key: 'admin_account_profile', setting_value: JSON.stringify(profile), updated_at: profile.createdAt },
      });
      const token = await signToken({ role: 'control_nwood_admin', ...profile, exp: Date.now() + 12 * 3600 * 1000 }, secret);
      return res.status(200).json({ ok: true, token, adminAccount: profile });
    }

    if (route === 'auth/login' && req.method === 'POST') {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');
      const envPass = (env.ADMIN_PASSCODE || '').trim();
      if (envPass && password === envPass) {
        const token = await signToken({ role: 'control_nwood_admin', name: 'Admin', exp: Date.now() + 12 * 3600 * 1000 }, secret);
        return res.status(200).json({ ok: true, token });
      }
      const settings = await baseQuery(fetch, env, { table: 'admin_settings', action: 'select', limit: 50 });
      const hashRow = settings.find((r) => r.setting_key === 'admin_password_hash');
      const profileRow = settings.find((r) => r.setting_key === 'admin_account_profile');
      const profile = profileRow?.setting_value ? JSON.parse(profileRow.setting_value) : null;
      const candidate = `sha256:${await sha256Hex(`${email || profile?.email || ''}:${password}:${secret}`)}`;
      if (!hashRow?.setting_value || hashRow.setting_value !== candidate) {
        return res.status(401).json({ error: 'Incorrect admin credentials.' });
      }
      const token = await signToken({ role: 'control_nwood_admin', ...profile, exp: Date.now() + 12 * 3600 * 1000 }, secret);
      return res.status(200).json({ ok: true, token, adminAccount: profile });
    }

    // All routes below require valid Bearer session
    const session = await verifyToken(bearer, secret);
    if (!session) return res.status(401).json({ error: 'Admin authentication required.' });

    if (route === 'overview') {
      const [channels, movies, cast, runs, settings] = await Promise.all([
        baseQuery(fetch, env, { table: 'channels', action: 'select', limit: 100 }),
        baseQuery(fetch, env, { table: 'movies', action: 'select', limit: 200, order: { column: 'published_at', ascending: false } }),
        baseQuery(fetch, env, { table: 'cast_members', action: 'select', limit: 500 }),
        baseQuery(fetch, env, { table: 'sync_runs', action: 'select', limit: 20, order: { column: 'ran_at', ascending: false } }).catch(() => []),
        baseQuery(fetch, env, { table: 'admin_settings', action: 'select', limit: 200 }).catch(() => []),
      ]);
      const contactMessages = settings
        .filter((r) => String(r.setting_key || '').startsWith('contact_msg_') && r.setting_value)
        .map((r) => { try { return JSON.parse(r.setting_value); } catch { return null; } })
        .filter(Boolean);
      return res.status(200).json({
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

    if (route === 'movies' && req.method === 'POST') {
      const b = req.body || {};
      const pseoJson = JSON.stringify(b.pseo || {});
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
        pseo_json: pseoJson,
        updated_at: new Date().toISOString(),
      };
      const saved = await baseQuery(fetch, env, { table: 'movies', action: 'upsert', key: b.slug, data: row });
      return res.status(200).json({ ok: true, movie: saved?.[0] || row });
    }

    if (route === 'channels' && req.method === 'POST') {
      const b = req.body || {};
      const slug = String(b.slug || b.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const saved = await baseQuery(fetch, env, {
        table: 'channels',
        action: 'upsert',
        key: slug,
        data: { ...b, slug, updated_at: new Date().toISOString() },
      });
      return res.status(200).json({ ok: true, channel: saved?.[0] || { ...b, slug } });
    }

    if (route === 'analytics') {
      const rows = await baseQuery(fetch, env, {
        table: 'admin_settings',
        action: 'select',
        filters: [{ field: 'setting_key', op: 'eq', value: 'site_analytics_v1' }],
        limit: 1,
      }).catch(() => []);
      let store = { totalHumanViews: 0, totalBotCrawls: 0, visitors: {}, pages: {}, referrers: {}, bots: {}, countries: {} };
      try { if (rows?.[0]?.setting_value) store = { ...store, ...JSON.parse(rows[0].setting_value) }; } catch {}
      return res.status(200).json({
        ok: true,
        analytics: {
          totals: {
            uniqueVisitors: Object.keys(store.visitors || {}).length,
            totalHumanViews: store.totalHumanViews || 0,
            totalBotCrawls: store.totalBotCrawls || 0,
            totalExternalReferrals: Object.values(store.referrers || {}).reduce((s, r) => s + (r.visits || 0), 0),
            countriesCount: Object.keys(store.countries || {}).length,
          },
          topPages: Object.entries(store.pages || {}).map(([path, p]) => ({
            path,
            humanViews: p.humanViews || 0,
            uniqueVisitors: (p.visitorIds || []).length,
            botCrawls: p.botCrawls || 0,
            referralViews: p.referralViews || 0,
            topReferrer: 'Direct',
          })),
          pagesWithHighestReferrers: [],
          biggestReferrers: Object.entries(store.referrers || {}).map(([host, r]) => ({
            host,
            visits: r.visits || 0,
            uniqueVisitors: (r.visitorIds || []).length,
            topPage: '/',
          })),
          bots: [],
          countries: [],
        },
      });
    }

    return res.status(404).json({ error: `Unknown admin route: ${route}` });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Admin function error' });
  }
}
